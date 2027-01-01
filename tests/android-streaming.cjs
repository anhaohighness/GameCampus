// Smoke-test Creator's exported JS and path index without a phone. Only the
// engine surface and gameplay model are stubbed. Real rendering needs a device.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const dir=__dirname+'/../build/android/data/assets/'
const src=fs.readFileSync(dir+'main/index.js','utf8')
const config=JSON.parse(fs.readFileSync(dir+'resources/cc.config.json'))
const types=new Map(Object.values(config.paths).map(([k,i])=>[k,config.types[i].slice(3)]))
class Node {
 constructor(name){this.name=name;this.components=new Map;this.children=[]}
 addComponent(Type){const c=new Type();c.node=this;this.components.set(Type,c);return c}
 getComponent(Type){return this.components.get(Type)}
 setSiblingIndex(){} setPosition(){} setScale(){} destroy(){}
}
class Graphics {rect(){} fill(){}}
class UITransform {setContentSize(){}}
class Label {static Overflow={}}
class Sprite {static SizeMode={}}
class AudioSource {stop(){} play(){}}
class SpriteFrame {reset(data){Object.assign(this,data)} destroy(){this.destroyed=true}}
const calls=[],refs=new Set()
const resources={
 getDirWithPath(dir,Type){return [...types].filter(([k,v])=> k.startsWith(dir+'/')&&v===Type.name).map(([path])=>({path}))},
 loadDir(dir,Type,done){this.load(this.getDirWithPath(dir,Type).map(p=>p.path),Type,done)},
 load(keys,Type,done){
   calls.push(keys.length)
   done(null,keys.map(key=>{
     assert.equal(types.get(key),Type.name,key)
     const name=key.replace('/spriteFrame','').split('/').at(-1)
     return {name,texture:name,addRef(){refs.add(name)},decRef(){assert.ok(refs.delete(name))}}
   }))
 }
}
const cc={resources,Node,Graphics,UITransform,Label,Sprite,AudioSource,SpriteFrame,AudioClip:class AudioClip{},JsonAsset:class JsonAsset{},Prefab:class Prefab{},TTFFont:class TTFFont{},Layers:{Enum:{}},Color:class{},Rect:class{},Size:class{},sys:{OS:{}},game:{},view:{setDesignResolutionSize(){}},ResolutionPolicy:{},KeyCode:{},director:{on(){}},Director:{},Component:class{},_decorator:{ccclass:()=>a=>a},cclegacy:{_RF:{push(){},pop(){}}}}
const defs={},mods={cc,'Journey.ts':{createJourney:()=>({})}}
vm.runInNewContext(src,{console,System:{register:(n,d,f)=>{defs[n.split('/').pop()]=[d,f]}}},{filename:'android.js'})
function load(n){
 n=n.replace('./','')
 if(mods[n])return mods[n]
 const [deps,init]=defs[n],obj=mods[n]={}
 const m=init((k,v)=>typeof k==='string'?obj[k]=v:Object.assign(obj,k))
 deps.forEach((dep,i)=>m.setters[i](load(dep)));m.execute();return obj
}
// Exercise startup and switching against the real native bundle exports.
const game=new (load('DancingStar.ts').DancingStar)()
game.node=new Node()
game.onLoad()
assert.ok(game.j, 'Startup must have initialized the game')
const {splitResources}=load('Streaming.ts')
const initial=(dir,type)=>splitResources(resources.getDirWithPath(dir,type).map(p=>p.path)).common.length
assert.deepEqual(calls,[2,5,3,initial('art',SpriteFrame),initial('audio',cc.AudioClip)])
game.selectResources()
assert.equal(refs.size,0)
assert.equal(game.forest.action(32,10),game.forest.poses[10])
for(let row=0;row<4;row++){
 const score=['ash','tide','ice','moon'][row]
 const bg='bg_'+['autumn','rain','frost','moon'][row]+'_panorama'
 game.j.level={c:{bg},[row===3?'stag':'bird']:{row,score}}
 game.selectResources()
 assert.equal(refs.size,row===3?7:6)
 assert.ok(refs.has(bg))
 for(let i=0;i<16;i++)assert.equal(game.forest.action(row*16+i,0).texture,score+'Act')
 assert.equal(game.forest.action(64,-1).texture,'mothAct')
 game.j.level=null
 game.j.menu={portrait:['ashwing','tidebreaker','frostweaver','moonkeeper'][row]}
 game.selectResources()
 game.forest.draw(null,{})
 assert.equal(game.forest.guardianFrames.length,0)
 assert.equal(refs.size,1)
 game.j.menu=null
 game.selectResources()
 assert.equal(refs.size,0)
}
game.j.level={c:{bg:'bg_rain_panorama'},passage:{beast:{}}}
game.selectResources()
assert.equal(game.forest.action(8,1).texture,'ashAct')
game.quitting=true
game.onDestroy()
assert.equal(refs.size,0)
console.log('OK Android bundle mock / 4 bosses, 64 actions, menu returns, pursuit, disposal')
