const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {indexResources} = require('../tools/resources.cjs')
const assets = path.resolve(__dirname, '../assets')
const ids = new Map()
function register(id, file) {
  assert.ok(id, 'Missing UUID: '+file)
  assert.ok(!ids.has(id), 'Duplicate UUID: '+ids.get(id)+' and '+file)
  ids.set(id, file)
}
function visit(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const file = path.join(dir, entry.name)
    if (entry.name.endsWith('.meta')) {
      assert.ok(fs.existsSync(file.slice(0,-5)), 'Orphan metadata: '+file)
      continue
    }
    const meta = JSON.parse(fs.readFileSync(file+'.meta', 'utf8'))
    register(meta.uuid, file)
    for (const sub of Object.values(meta.subMetas || {})) register(sub.uuid, file)
    if (entry.isDirectory()) {
      assert.equal(meta.importer, 'directory', file)
      visit(file)
    }
  }
}
visit(assets)

const imports = {art:'image', audio:'audio-clip', fonts:'ttf-font', prefabs:'prefab', data:'json'}
const counts = []
for (const [group, importer] of Object.entries(imports)) {
  const files = indexResources(group)
  assert.ok(files.size, 'Empty group: '+group)
  counts.push(group+'='+files.size)
  for (const [key, file] of files) {
    const meta = JSON.parse(fs.readFileSync(file+'.meta', 'utf8'))
    assert.equal(meta.importer, importer, file)
    if (group === 'art') {
      const frame = Object.values(meta.subMetas).find(sub => sub.importer === 'sprite-frame')
      assert.equal(frame?.displayName, key, file)
    }
  }
  if (group === 'prefabs') {
    for (const key of ['Traveler','Creature','Device','Spark','Terrain']) assert.ok(files.has(key), key)
  }
  if (group === 'audio') {
    for (const key of ['bell','blade','charge','heartbeat','hit','hurt','leap','roll','shine','whimper',
                       'roar0','roar1','roar2','roar3','rain','water','crown','raptor']) assert.ok(files.has(key), key)
    for (const boss of ['ash','tide','ice','moon']) {
      for (const part of ['00','01','10','11']) {
        const key = 'score'+boss+part
        assert.ok(files.has(key), key)
      }
    }
  }
}
console.log('OK Cocos metadata and unique resource keys · '+counts.join(' '))
