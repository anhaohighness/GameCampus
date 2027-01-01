// Run after a Creator Android export. Check the actual bundle, not just source files.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {indexResources} = require('../tools/resources.cjs')
const assets = path.resolve(__dirname, '../build/android/data/assets')
const root = path.resolve(__dirname, '../assets/resources')
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const main = read(path.join(assets, 'main/cc.config.json'))
const scene = 'db://'+require('../tools/native.json').scene
assert.ok(Object.hasOwn(main.scenes, scene), scene)
const bundle = path.join(assets, 'resources')
const config = read(path.join(bundle, 'cc.config.json'))
const paths = new Map(Object.values(config.paths).map(([key,type]) => [key, config.types[type]]))
let webp = 0, png = 0
const groups = {art:'cc.ImageAsset', data:'cc.JsonAsset', audio:'cc.AudioClip', fonts:'cc.TTFFont', prefabs:'cc.Prefab'}
for (const [group,type] of Object.entries(groups)) {
  for (const source of indexResources(group).values()) {
    const key = path.relative(root,source).split(path.sep).join('/').slice(0,-path.extname(source).length)
    assert.equal(paths.get(key), type, key)
    if (group !== 'art') continue
    assert.equal(paths.get(key+'/spriteFrame'), 'cc.SpriteFrame', key)
    const {uuid} = read(source+'.meta')
    const id = uuid.slice(0,2)+'/'+uuid
    const fmt = read(path.join(bundle, 'import', id+'.json'))[5][0].fmt
    const base = path.join(bundle, 'native', id)
    if (fmt === '4') {
      const data = fs.readFileSync(base+'.webp')
      assert.equal(data.toString('ascii',0,4),'RIFF',key)
      assert.equal(data.toString('ascii',8,12),'WEBP',key)
      assert.equal(data.readUInt32LE(4)+8,data.length,key)
      assert.ok(!fs.existsSync(base+'.png'), key)
      webp++
    } else {
      assert.equal(fmt,'0',key)
      assert.ok(fs.existsSync(base+'.png') && !fs.existsSync(base+'.webp'),key)
      png++
    }
  }
}
if (process.argv.includes('--compact')) assert.ok(webp > 0, 'Expected compact Android export')
require('./android-streaming.cjs')
console.log('OK Android scene, bundle paths, sprite frames and textures', {webp,png})
