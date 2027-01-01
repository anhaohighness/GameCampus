const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {indexResources} = require('../tools/resources.cjs')
const {ResourceSlot, splitResources, stems, bossSheets} = require('../assets/scripts/Streaming.ts')

const images = indexResources('art')
function catalog(files, suffix) {
  const root = path.resolve(__dirname, '../assets/resources')
  return splitResources([...files.values()].map(file =>
    path.relative(root,file).split(path.sep).join('/').slice(0,-path.extname(file).length)+suffix))
}
const art = catalog(images,'/spriteFrame')
const audio = catalog(indexResources('audio'),'')
const gallery = ['ashwing','tidebreaker','frostweaver','moonkeeper']
const backgrounds = ['autumn','rain','frost','moon'].map(key=>'bg_'+key+'_panorama')
for (const k of [...gallery,...backgrounds,...bossSheets,'dawn']) {
  assert.ok(art.deferred.has(k), k)
}
for (const k of ['forest','veil','mothAct','guardians','heroMoves','knights']) {
  assert.ok(art.common.some(p=>p.endsWith('/'+k+'/spriteFrame')), k)
}
const parts = name => stems.map(s=>'score'+name+s)
for (const k of ['ash','tide','ice','moon'].flatMap(parts)) assert.ok(audio.deferred.has(k),k)
assert.ok(audio.common.every(key=>!key.includes('/music/bosses/')))

const pending = []
const live = new Map()
function queue(paths,done) { pending.push({paths,done}) }
function finish(names) {
  assert.equal(pending.length,1)
  const items = names.map(name=>({name,refs:0,addRef(){this.refs++},decRef(){this.refs--}}))
  pending.shift().done(null,items)
  return items
}
const page = new ResourceSlot(live,art.deferred,queue)
page.select(gallery[0])
page.select(gallery[0])
page.select(gallery[1])
page.select(gallery[2])
assert.equal(finish([gallery[0]])[0].refs,0)
assert.equal(live.size,0)
assert.deepEqual(pending[0].paths,[art.deferred.get(gallery[2])])
const frame = finish([gallery[2]])[0]
assert.equal(frame.refs,1)
assert.equal(live.get(gallery[2]),frame)
page.select(gallery[2])
assert.equal(pending.length,0)
page.select(gallery[3])
assert.equal(frame.refs,0)
page.close()
assert.equal(finish([gallery[3]])[0].refs,0)
page.select(gallery[0])
assert.equal(pending.length,0)
assert.equal(live.size,0)

const score = new ResourceSlot(live,audio.deferred,queue,parts)
score.select('ash')
score.select()
score.select('ash')
const band = finish(parts('ash').reverse())
assert.equal(live.size,4)
score.select('ice')
assert.ok(band.every(clip=>clip.refs===0))
assert.equal(live.size,0)
const warn = console.warn
let warnings = 0
try {
  console.warn = ()=>warnings++
  assert.ok(finish(parts('ice').slice(0,3)).every(clip=>clip.refs===0))
  assert.equal(live.size,0)
  score.select('ice')
  assert.equal(pending.length,0)
  score.select('moon')
  pending.shift().done(new Error('offline'),undefined)
  assert.equal(warnings,2)
} finally { console.warn = warn }
score.select()
score.select('moon')
const last = finish(parts('moon'))
score.close()
assert.ok(last.every(clip=>clip.refs===0))
assert.equal(live.size,0)

let full=0, deferred=0
for (const [key,file] of images) {
  const png=fs.readFileSync(file)
  const bytes=png.readUInt32BE(16)*png.readUInt32BE(20)*4
  full+=bytes
  if (art.deferred.has(key)) deferred+=bytes
}
console.log('OK dynamic resources, late callbacks, close, partial scores and retry')
console.log('Startup assets',art.common.length,'images,',audio.common.length,'clips. RGBA estimate (MiB) all / initial:',
  (full/1048576).toFixed(1),((full-deferred)/1048576).toFixed(1))
