import { readFileSync, writeFileSync, existsSync, copyFileSync, constants } from 'node:fs'
import { join } from 'node:path'
if (process.argv[2] === '--import') {
  for (const file of ['Azerbaijan_Guardian.glb', 'Armenian_Sentinel.glb', 'ak47.glb', 'freesound_community-ak-47-89833.mp3', 'guard-tower.glb', 'razor-wire-fence.glb', 'field-howitzer.glb', 'anti-tank-hedgehog.glb', 'ilham aliyev ses.mp3']) {
    if (!existsSync(file)) copyFileSync(join(process.argv[3], file), file, constants.COPYFILE_EXCL)
    if (file.endsWith('.glb')) inspect(readFileSync(file))
  }
  process.exit(0)
}
function inspect(b) {
  if (b.toString('ascii',0,4) !== 'glTF') return console.log(b.length,b.subarray(0,64))
  const g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)))
  console.log(
    b.length,
    g.asset,
    g.nodes?.slice(0, 10).map((n) => n.name),
    g.skins?.length,
    g.animations?.map((a) => a.name),
    g.extensionsUsed,
    g.images?.length,
    g.meshes?.length,
    g.meshes?.[0].primitives.map((p) => [p.targets?.length, g.accessors[p.attributes.POSITION]]).slice(0, 3),
  )
}
inspect(readFileSync('ilham aliyev.glb'))
if (process.argv.includes('--download')) {
  const file = 'Soldier.glb'
  if (!existsSync(file)) {
    const r = await fetch(
      'https://raw.githubusercontent.com/mrdoob/three.js/r180/examples/models/gltf/Soldier.glb',
    )
    if (!r.ok) throw Error(r.status)
    const b = Buffer.from(await r.arrayBuffer())
    inspect(b)
    writeFileSync(file, b)
  } else inspect(readFileSync(file))
}
