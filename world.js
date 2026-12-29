import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import towerURL from './guard-tower.glb?url'
import wireURL from './razor-wire-fence.glb?url'
import gunURL from './field-howitzer.glb?url'
import barrierURL from './anti-tank-hedgehog.glb?url'

export async function checkpoint(scene, map) {
  const loader = new GLTFLoader()
  const [tower, wire, gun, barrier] = await Promise.all(
    [towerURL, wireURL, gunURL, barrierURL].map(url => loader.loadAsync(url))
  )
  const mixers = []
  function place(asset, x, z, length, angle = 0, clip) {
    const model = asset.scene.clone()
    const bounds = new THREE.Box3().setFromObject(model)
    const size = bounds.getSize(new THREE.Vector3())
    // Align the longest horizontal axis along the road before applying local yaw.
    model.rotation.y += angle + (size.x > size.z ? Math.PI / 2 : 0)
    model.scale.multiplyScalar(length / Math.max(size.x, size.z))
    bounds.setFromObject(model)
    const center = bounds.getCenter(new THREE.Vector3())
    model.position.add(new THREE.Vector3(x - center.x, -bounds.min.y, z - center.z))
    model.traverse(part => {
      if (part.isMesh) part.castShadow = part.receiveShadow = true
    })
    scene.add(model)
    map.boxes.push(bounds.setFromObject(model))
    if (clip) {
      const mixer = new THREE.AnimationMixer(model)
      mixer.clipAction(THREE.AnimationClip.findByName(asset.animations, clip)).play()
      mixers.push(mixer)
    }
  }
  place(tower, -5, -13, 3.4, 0, 'Sweep')
  place(tower, 5, -57, 3.4, Math.PI, 'Sweep')
  place(gun, 5, -24, 5, 0, 'Elevate')
  for (const z of [-17, -21, -25]) place(wire, -5.6, z, 4)
  for (const z of [-49, -53]) place(wire, 5.6, z, 4)
  for (const [x,z] of [[4,-7], [5.5,-8], [-4,-29], [4,-41], [-4,-61]]) {
    place(barrier, x, z, 1.6, z * .3)
  }
  const update = map.update
  map.update = (time, dt) => {
    update(time, dt)
    for (const mixer of mixers) mixer.update(dt)
  }
}

export function world(scene) {
  const V = THREE.Vector3, C = THREE.Color
  const boxes = []
  let seed = 31871
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  const range = (a, b) => a + (b - a) * rand()
  const pick = a => a[Math.floor(rand() * a.length)]
  const tint = (color, k) => new C(color).multiplyScalar(k)
  const solid = (x, z, w, h, d, y = 0) => boxes.push(new THREE.Box3(
    new V(x - w / 2, y, z - d / 2), new V(x + w / 2, y + h, z + d / 2)))

  scene.fog = new THREE.FogExp2(0xe8c6a3, 0.0058)
  scene.background = new C(0xe8c6a3)
  const sunDir = new V(-0.49, 0.36, -1).normalize()
  const sun = new THREE.DirectionalLight(0xffd197, 3.45)
  sun.target.position.set(0, 0, -25)
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 100)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -49, right: 49, bottom: -31, top: 31, near: 12, far: 190 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00018
  scene.add(sun, sun.target, new THREE.HemisphereLight(0xc4dcff, 0xc09470, 1.65))

  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { lightDir: { value: sunDir } },
    vertexShader: `varying vec3 dir;
      void main(){dir=position; gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
    fragmentShader: `varying vec3 dir; uniform vec3 lightDir;
      float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(dir);float h=max(d.y,0.),r=length(d-lightDir);
        vec3 col=mix(vec3(.94,.63,.39),vec3(.13,.35,.61),1.-exp(-3.7*h));
        vec2 p=d.xz*vec2(2.1,4.2)/(h+.045);
        float n=.55*noise(p)+.26*noise(p*2.1)+.13*noise(p*4.4)+.06*noise(p*9.);
        col=mix(col,mix(vec3(1.35,.94,.64),vec3(.75,.73,.72),h),smoothstep(.49,.73,n)*smoothstep(.02,.18,h)*.83);
        col+=vec3(1.,.57,.19)*(.65*exp(-4.*r)+1.7*exp(-26.*r)+5.*(1.-smoothstep(.013,.015,r)));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled = false
  sky.renderOrder = -10
  scene.add(sky)

  // Tileable, hand-layered surfaces. The road runs along the canvas Y axis.
  function texture(kind) {
    const canvas = document.createElement('canvas')
    const N = canvas.width = canvas.height = 512
    const ctx = canvas.getContext('2d')
    function rect(color, x, y, w, h) {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    rect({ stone: '#887963', road: '#96816b', field: '#90804e', tile: '#b96e4a' }[kind], 0, 0, N, N)
    if (kind === 'stone') {
      for (let y = 0; y < N; y += 32) {
        for (let x = -range(20, 90); x < N;) {
          const w = range(38, 102)
          ctx.fillStyle = pick(['#cebda1', '#bca88e', '#dbc7a7', '#b39e83', '#cfb596'])
          ctx.beginPath()
          ctx.roundRect(x, y + 1, w - 2, 29, range(2, 6))
          ctx.fill()
          rect('#fff1ce55', x + 4, y + 2, w - 10, 2)
          x += w
        }
      }
    } else if (kind === 'tile') {
      for (let x = 0; x < N; x += 32) {
        rect('#602c2099', x, 0, 6, N)
        rect('#ffd29c66', x + 7, 0, 8, N)
      }
      for (let y = 0; y < N; y += 64) rect('#48180988', 0, y, N, 5)
    } else {
      for (let i = 0; i < 3500; i++) {
        const x = rand() * N, y = rand() * N
        ctx.fillStyle = pick(['#44362210', '#efcf9713', '#62573612'])
        ctx.beginPath()
        ctx.ellipse(x, y, range(2, 23), range(4, 33), 0, 0, 7)
        ctx.fill()
      }
      if (kind === 'road') {
        for (const x of [99, 201, 311, 413]) {
          for (let i = 0; i < 650; i++) {
            rect(rand() < .4 ? '#5236220b' : '#ffe0ae12', x + (rand() + rand() - 1) * 31, rand() * N, range(1, 6), range(4, 55))
          }
        }
        for (let i = 0; i < 4300; i++) rect(pick(['#392d2455', '#ffebbf55']), rand() * N, rand() * N, range(1, 4), 1.2)
      }
    }
    const image = ctx.getImageData(0, 0, N, N), data = image.data
    for (let i = 0; i < data.length; i += 4) {
      const value = range(-19, 19)
      for (let j = 0; j < 3; j++) data[i + j] += value
      if (kind === 'road') data[i + 3] = 255 * Math.min(1, (256 - Math.abs(i / 4 % N - 256)) / range(26, 54))
    }
    ctx.putImageData(image, 0, 0)
    const map = new THREE.CanvasTexture(canvas)
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    return map
  }
  function surface(kind, w, d, y, z, u, v) {
    const map = texture(kind)
    map.repeat.set(u, v)
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map, transparent: kind === 'road', depthWrite: kind !== 'road' }))
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(0, y, z)
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  surface('field', 300, 260, 0, -22, 37, 32)
  surface('road', 9.8, 120, .009, -33, 1, 10)

  // A single instanced draw per geometry/material pair.
  const batches = []
  const cube = new THREE.BoxGeometry()
  function batch(geo = cube, map = null, cast = true) {
    const b = { geo, mat: new THREE.MeshStandardMaterial({ map, roughness: .94 }), cast, items: [] }
    batches.push(b)
    return b
  }
  const wood = batch(), masonry = batch(cube, texture('stone')), roof = batch(cube, texture('tile'))
  masonry.mat.map.repeat.set(2, 1.45)
  roof.mat.map.repeat.set(2, 1.3)
  const trunk = batch(new THREE.CylinderGeometry(.38, .54, 1, 8))
  const foliage = batch(new THREE.IcosahedronGeometry(.5, 1))
  const rock = batch(new THREE.DodecahedronGeometry(.5)), bag = batch(new THREE.SphereGeometry(.5, 10, 7))
  const grass = batch(new THREE.ConeGeometry(.5, 1, 3), null, false)
  const detail = batch(cube, null, false)
  const obj = new THREE.Object3D()
  function put(b, x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz)
    obj.updateMatrix()
    b.items.push([obj.matrix.clone(), new C(color)])
  }
  function beam(b, a, end, width, color) {
    const delta = end.clone().sub(a)
    obj.position.lerpVectors(a, end, .5)
    obj.quaternion.setFromUnitVectors(new V(0, 1, 0), delta.clone().normalize())
    obj.scale.set(width, delta.length(), width)
    obj.updateMatrix()
    b.items.push([obj.matrix.clone(), new C(color)])
  }

  // Folded ridges with a saddle over the road and colder high peaks behind it.
  for (let layer = 0; layer < 3; layer++) {
    const cols = 240, rows = 27, pos = [], colors = [], indices = []
    for (let j = 0; j <= rows; j++) {
      const f = j / rows
      for (let i = 0; i <= cols; i++) {
        const a = (i / cols - .5) * Math.PI * 2
        const k = a + layer * 1.7
        const ridge = .76 + .15 * Math.sin(7*k) + .11 * Math.cos(15*k) + .055 * Math.sin(39*k) + .03 * Math.cos(91*k)
        const r = 25 + 32 * layer + f * (43 + 24 * layer) + 5 * Math.sin(k * 9 + f * 2)
        const valley = Math.exp(-a*a*6)
        const y = -4 + f * ridge * (35 + layer * 33) * (1 - valley * (.91 - layer * .28)) + range(-1.2, 1.2)
        // Keep the foothills outside the playable rectangle, including its corners.
        const edge = Math.min(26 / Math.abs(Math.sin(a)), 52 / Math.abs(Math.cos(a)))
        const radius = r + edge - 19
        pos.push(Math.sin(a)*radius, y, -29 - Math.cos(a)*(radius + 28 * valley))
        const c = new C(['#53603c', '#565d52', '#67657a'][layer])
        c.lerp(new C('#958471'), Math.max(0, f - .5)).multiplyScalar(range(.77, 1.17))
        if (y > 64 + range(-5, 5)) c.lerp(new C('#ebe4d9'), .83)
        colors.push(c.r, c.g, c.b)
        const p = j * (cols + 1) + i
        if (j && i) indices.push(p-cols-2, p-cols-1, p, p-cols-2, p, p-1)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })))
  }

  const chimneys = []
  const timber = '#573b2b', dark = '#312d29'
  function house(s, front, z, w, d, floors) {
    const x = s * (front + w / 2), h = floors * 3 + .35
    const stone = pick(['#fff5dd', '#e8e2d6', '#dcc4ac', '#e3e1db'])
    const paint = pick(['#46635c', '#79513c', '#52616a', '#634237'])
    const tiles = pick(['#d5a48c', '#ffc49e', '#b4a8a4', '#f4dfce'])
    solid(x, z, w, h, d)
    put(masonry, x, h/2, z, w, h, d, stone)
    put(masonry, x, .26, z, w+.12, .52, d+.12, '#958775')
    for (let level = 0; level < floors; level++) {
      const base = level * 3
      put(wood, x, base+3.18, z, w+.19, .18, d+.19, timber)
      for (let j = -1; j <= 1; j++) {
        const door = !level && !j, cz = z + j*d*.31, cy = base + (door ? 1.16 : 1.68)
        const fx = s * (front - .09), height = door ? 2.32 : 1.38
        put(detail, fx, cy, cz, .17, height+.2, 1.32, timber)
        put(detail, fx-s*.1, cy, cz, .06, height, 1.13, door ? paint : pick(['#344042', '#202a2d', '#576267', '#ad8051']))
        put(detail, fx-s*.14, cy, cz, .05, height, .065, timber)
        put(detail, fx-s*.14, cy+.13, cz, .06, .07, 1.14, timber)
        put(wood, fx, cy-height/2, cz, .42, .11, 1.48, '#ad9577')
        if (!door) for (const side of [-1, 1]) {
          put(detail, fx, cy, cz+side*.89, .12, 1.53, .43, paint)
          for (const dy of [-.52, .52]) put(detail, fx-s*.075, cy+dy, cz+side*.89, .045, .07, .43, dark)
        }
      }
      for (const side of [-1, 1]) for (const dx of [-1, 1]) {
        const wz = z + side*(d/2+.045), wx = x + dx*w*.26
        put(detail, wx, base+1.64, wz, 1.43, 1.68, .1, timber)
        put(detail, wx, base+1.64, wz+side*.06, 1.2, 1.45, .06, '#303d40')
        put(detail, wx, base+1.64, wz+side*.1, .07, 1.45, .05, '#b49b78')
        put(detail, wx, base+1.81, wz+side*.1, 1.2, .07, .05, '#b49b78')
        put(wood, wx, base+.84, wz, 1.62, .13, .37, '#bca484')
      }
    }
    if (floors === 2) {
      const bx = s*(front-.73)
      put(wood, bx, 3.18, z, 1.55, .2, d-.4, timber)
      solid(bx, z, 1.55, .2, d-.4, 3.08)
      put(wood, bx-s*.67, 4.19, z, .12, .13, d-.4, paint)
      for (let i = 0; i <= 24; i++) {
        const post = i%8 === 0
        put(wood, bx-s*.67, post ? 4.62 : 3.72, z+(i/24-.5)*(d-.6), post ? .14 : .06, post ? 2.9 : .94, post ? .14 : .06, paint)
      }
    }
    const slope = range(.32, .45), rise = Math.tan(slope)*d/2
    for (let j = 0; j < 12; j++) put(wood, x, h+rise*(j+.5)/12, z, w, rise/12+.015, d*(1-j/12), tint(timber, range(.8, 1.25)))
    for (const side of [-1, 1]) {
      const run = d/2+.54
      put(roof, x-s*(floors === 2 ? .62 : 0), h+rise-run*Math.tan(slope)/2, z+side*run/2, w+(floors === 2 ? 2.42 : 1.16), .2, run/Math.cos(slope), tiles, side*slope)
    }
    put(wood, x, h+rise+.08, z, w+1.22, .22, .28, '#774331')
    const chimney = new V(x+s*w*.23, h+rise+1, z+.19*d)
    put(masonry, chimney.x, chimney.y-1.35, chimney.z, .69, 2.7, .67, '#d3c3ac')
    put(wood, chimney.x, chimney.y, chimney.z, .83, .18, .82, dark)
    if (rand() < .48) chimneys.push(chimney)
  }

  function tree(x, z, tall, distant = false) {
    const h = tall ? range(8, 14) : range(4.6, 8.3)
    const green = pick(['#697333', '#40542c', '#828039', '#9a853b', '#53632b'])
    if (!distant) solid(x, z, .44, h*.6, .44)
    put(trunk, x, h*.3, z, .44, h*.6, .44, '#594331')
    for (let j = 0; j < (distant ? 3 : 11); j++) {
      const a = j*2.4, radius = (tall ? .55 : h*.22)*rand()
      const px = x+Math.sin(a)*radius, pz = z+Math.cos(a)*radius
      const py = h*(tall ? range(.44,.79) : range(.59,.86))
      const w = tall ? range(1.3,2) : h*range(.32,.52)
      if (!distant && j%3 === 0) beam(trunk, new V(x,h*.25,z), new V(px,py,pz), .18, '#594331')
      put(foliage, px, py, pz, w, tall ? h*.47 : w*.91, w, tint(green, range(.69,1.29)), 0, a, range(-.15,.15))
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = 9-i*13.4 + s*1.4
      const front = range(9.5, 12.6), depth = range(7.5, 9.4)
      house(s, front, z, range(6.2, 8.1), depth, rand() < .48 ? 2 : 1)
      tree(s*range(9, 15), z-6.55, i%3 !== 1)
      tree(s*range(20.9, 22.4), z+2, false)
      const fx = s*(front-2.35), length = depth*.41
      for (const side of [-1, 1]) {
        const cz = z+side*(length/2+1.23)
        solid(fx, cz, .23, 1.13, length)
        if ((i+side)%3 === 0) put(masonry, fx, .54, cz, .23, 1.08, length, '#ddd2bb')
        else {
          for (const y of [.37,.86]) put(wood, fx, y, cz, .12, .14, length, timber)
          for (let n = 0; n <= 10; n++) {
            const h = range(.98,1.2)
            put(wood, fx-s*.08, h/2, cz+(n/10-.5)*length, .09, h, .19, tint('#936d48',range(.65,1.16)), range(-.05,.05))
          }
        }
      }
    }
    for (let i = 0; i < 85; i++) tree(s*range(25, 58), range(-104, 30), rand() < .45, true)
    let prev
    for (let i = 0; i < 6; i++) {
      const x = s*6.65, z = 14-i*18+s*1.2, y = range(6.25,6.85)
      solid(x, z, .3, y, .3)
      put(trunk, x, y/2, z, .29, y, .29, '#66513d')
      put(wood, x, y-.22, z, 1.76, .14, .16, timber)
      for (const dx of [-.68,0,.68]) {
        put(detail, x+dx, y-.07, z, .1, .22, .1, '#8c9990')
        if (!prev) continue
        let p = new V(x+dx, prev.y, prev.z)
        for (let n = 1; n <= 12; n++) {
          const f = n/12
          const q = new V(x+dx, prev.y+(y-prev.y)*f-4*f*(1-f)*(.97+dx*.19), prev.z-18*f)
          beam(detail, p, q, .025, '#211e1c')
          p = q
        }
      }
      prev = { y, z }
    }
  }

  function sandbags(x, z, w) {
    solid(x,z,w,1.02,.7)
    for (let j = 0; j < 5; j++) {
      let left = 0
      while (left < w-.01) {
        const span = Math.min(w-left, !left && j%2 ? .34 : .67)
        put(bag, x-w/2+left+span/2, .11+j*.197, z+range(-.04,.04), span*1.17, .29, .66, tint('#aa9769',range(.82,1.12)), 0, range(-.12,.12))
        left += span
      }
    }
  }
  sandbags(-2.45,-34,2)
  sandbags(2.45,-47,2)
  for (const s of [-1,1]) {
    const x = s*5.54, z = s < 0 ? -32 : -45
    sandbags(x,z,2.65)
    for (let i = 0; i < 3; i++) {
      const cz = z-1.16-(i%2)*1.12, y = i === 2 ? 1.32 : .44
      solid(x, cz, 1.27, .88, 1.04, y-.44)
      put(wood, x, y, cz, 1.24, .88, 1, '#68633d')
      for (const dx of [-.46,.46]) put(wood, x+dx, y, cz, .09, .92, 1.06, '#383c2e')
      for (const dy of [-.34,.34]) put(wood, x, y+dy, cz, 1.28, .1, 1.05, '#898056')
      put(detail, x, y, cz+.51, .33, .13, .03, '#c6b98e')
    }
    solid(s*4.65,z+.65,.16,2.32,.16)
    for (let j = 0; j < 8; j++) put(wood,s*4.65,.145+j*.29,z+.65,.16,.29,.16,j%2 ? '#ab3925' : '#e2d6bc')
  }

  for (let i = 0; i < 2900; i++) {
    const x = (rand()<.5 ? -1 : 1)*range(4.42, 24), z = range(-85,18)
    if (i < 370) {
      const w = range(.09, x*x > 58 ? 1.12 : .48)
      put(rock,x,.14*w,z,w,.72*w,w*.84,tint('#8e816c',range(.66,1.36)),.2,rand()*5,.25)
      if (w > .5) solid(x,z,w,w*.51,w)
    }
    const color = pick(['#918338','#aa954d','#776f32','#66662c','#bdab63'])
    for (let n = 0; n < 5; n++) {
      const h = range(.12,.53)
      put(grass,x+range(-.17,.17),h*.4,z+range(-.17,.17),.065,h,.085,color,range(-.5,.5),rand()*6,range(-.55,.55))
    }
  }

  // Stone viaduct across the far end of the valley.
  for (let i = -3; i <= 3; i++) {
    const x = i*10
    solid(x,-101,10,1.5,4,6.5)
    solid(x-5,-101,1.62,6.7,4)
    put(masonry,x,7.25,-101,10.05,1.5,4,'#bcad99')
    put(masonry,x-5,3.35,-101,1.62,6.7,4,'#b2a58e')
    for (let j = 0; j < 18; j++) {
      const a = (j+.5)*Math.PI/18
      put(masonry,x+4.64*Math.cos(a),2.7+4.64*Math.sin(a),-101,1.16,.91,4.1,'#d7c6ae',0,0,a)
    }
    for (let j = 0; j < 10; j++) {
      const dx = j-4.5, h = 4.35-Math.sqrt(Math.max(0, 4.3**2-dx**2))
      put(masonry,x+dx,7-h/2,-101,1.02,h,3.96,'#bfae97')
    }
    put(wood,x,8.56,-99.2,10,.16,.16,dark)
    for (let j = -4; j <= 4; j+=2) put(wood,x+j,8.26,-99.2,.15,.62,.15,dark)
  }
  for (const { geo, mat, items, cast } of batches) {
    const mesh = new THREE.InstancedMesh(geo, mat, items.length)
    items.forEach(([matrix,color], i) => {
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,color)
    })
    mesh.castShadow = cast
    mesh.receiveShadow = true
    scene.add(mesh)
  }

  const puff = document.createElement('canvas')
  puff.width = puff.height = 64
  const ctx = puff.getContext('2d'), gradient = ctx.createRadialGradient(32,32,0,32,32,32)
  gradient.addColorStop(0,'#fff')
  gradient.addColorStop(1,'#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,64,64)
  const particles = new THREE.BufferGeometry()
  const points = new THREE.BufferAttribute(new Float32Array(chimneys.length*12*3),3)
  const shades = new THREE.BufferAttribute(new Float32Array(points.count*4),4)
  particles.setAttribute('position',points)
  particles.setAttribute('color',shades)
  const smoke = new THREE.Points(particles,new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(puff), size: 2.1, transparent: true, depthWrite: false, vertexColors: true
  }))
  smoke.frustumCulled = false
  scene.add(smoke)
  function update(t, dt) {
    for (let i = 0; i < points.count; i++) {
      const p = chimneys[Math.floor(i/12)], f = (t*.13+i*.417)%1
      points.setXYZ(i,p.x+f*f*4+Math.sin(i+t)*f*.47,p.y+f*5.7,p.z+Math.cos(i+t*.7)*f)
      shades.setXYZW(i,.78,.74,.68,.26*(1-f))
    }
    points.needsUpdate = shades.needsUpdate = true
  }
  update(0,0)
  return { boxes, update }
}
