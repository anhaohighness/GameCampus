const assert=require('node:assert/strict')
const fs=require('node:fs')
const {stripTypeScriptTypes}=require('node:module')
const routes=require('../assets/resources/data/campaign.json')
const src=fs.readFileSync(__dirname+'/../assets/scripts/Motion.ts','utf8')
const url='data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(src)).toString('base64')
async function run(){
 const {Motion}=await import(url)
 const body=new Motion()
 const surface=(x,w,y,i)=>({x,w,y,i,enabled:true})
 const low=surface(20,200,303),high=surface(20,200,295)
 for(const pair of [[low,high],[high,low]]){
  body.reset(60,266);body.setVelocityY(930);body.step(500,pair)
  assert.equal(body.support,high)
 }
 high.enabled=false
 body.reset(60,266);body.setVelocityY(930);body.step(500,[high,low])
 assert.equal(body.support,low)
 body.reset(60,305);body.setVelocityY(-715);body.step(500,[low])
 assert.equal(body.support,null)
 const issues=[]
 let recoveries=0
 assert.equal(Object.keys(routes).length,15)
 for(const [id,c] of Object.entries(routes)){
  const path=c.steps.map(([x,w,y],i)=>surface(x,w,y,i))
  const safety=(c.safety||[]).map(([x,w,y,to])=>({...surface(x,w,y),to}))
  const ledges=path.concat(safety),width=path.at(-1).x+path.at(-1).w
  assert(width>=1280&&path.length>1,id+' playable extent')
  if(id.startsWith('M'))assert.equal(c.enemies.length,0,id+' quiet memory')
  else assert(c.enemies.length>=4&&c.enemies.every(([i,k])=>path[i]&&k>=0&&k<10))
  assert.equal(c.loops.length,0,id+' obsolete two-seal circuit')
  assert.equal(!!c.notes,id==='C1-02',id+' bell challenge belongs to the belfry')
  const stable=i=>!['break','flip'].includes(c.steps[i][3])
  assert(c.enemies.every(([i])=>stable(i)),id+' enemy on timed platform')
  assert(safety.every(l=>stable(l.to)),id+' unstable recovery')
  assert((c.anchors||[]).every(([i,,,required])=>!required||stable(i)),id+' unstable swing launch')
  const zone=c.explore
  assert.equal(c.steps[zone.start][3],'lamp',id+' entry')
  assert.equal(c.steps[zone.end][3],'lamp',id+' return')
  assert(zone.end>=zone.start)
  assert.equal(zone.out,c.course.start*(-1)**c.course.turns.filter(t=>!t.practiceOnly&&t.lamp<=zone.end).length)
  if(zone.cell)assert(zone.tiles[zone.cache],id+' secret entrance')
  for(const room of [zone,zone.cell].filter(Boolean)){
   const {tiles,lift,links}=room
   assert(tiles.some(([,,,role])=>role==='exit'),id+' exit')
   assert(lift.every(i=>tiles[i]),id+' lift')
   assert((room.seals||0)<=tiles.filter(a=>a[3]==='seal').length,id+' seals')
   const graph=tiles.map(()=>[])
   for(const edge of links){
    const [a,b]=edge.split('-').map(Number)
    assert(tiles[a]&&tiles[b]&&a!==b,id+' broken map edge '+edge)
    graph[a].push(b);graph[b].push(a)
   }
   const reach=new Set([0])
   for(const i of reach)for(const n of graph[i])reach.add(n)
   assert.equal(reach.size,tiles.length,id+' isolated platform on map')
   for(const [x,y,w,tag] of tiles){
    assert(x>=w/2&&w>=120&&y>100,id+' room bounds')
    if(tag?.startsWith('note'))assert(c.notes.keys[+tag.slice(4)],id+' invalid island')
   }
  }
  assert(Array.isArray(c.loops))
  if(c.notes){
   const keys=c.notes.keys.map(([kind,i,key])=>{
    assert(path[i]&&i<c.notes.gate,id+' invalid note platform')
    return key||kind+'-'+i
   })
   assert.equal(new Set(keys).size,keys.length,id+' duplicate save key')
   assert.equal(c.steps[c.notes.gate][3],'lamp',id+' missing gate lamp')
   if(zone.bellTower){
    assert.deepEqual(keys,['swing-3','guard-22','perch-35'])
    for(const j of keys.keys())assert.equal(zone.tiles.filter(t=>t[3]==='note'+j).length,1)
    assert(c.course.turns.some(t=>!t.practiceOnly&&t.lamp>c.notes.keys[2][1]),'missing retry door')
   }
  }
  if(c.grove){
   const {vine,spring}=c.grove
   assert(stable(vine)&&stable(spring)&&vine<spring&&spring+1===zone.start)
   assert(path[spring].y-path[zone.start].y>185,id+' spring should matter')
  }
  for(const [hub,left,top] of c.loops){
   assert.equal(c.steps[hub][3],'lamp')
   assert(path[left].x<path[hub].x&&path[left].y<path[hub].y)
   const edge=path[top].x+path[top].w
   assert(edge>path[hub].x&&edge<path[hub].x+path[hub].w)
  }
  if(id==='C1-03'){
   assert(c.anchors.some(([i,,,required])=>i===7&&required))
   assert(path[8].x-path[7].x-path[7].w>=550)
  }
  assert.equal(c.steps.filter(a=>a[3]==='lamp').length,c.checkpoints.length,id)
  assert.equal(c.steps.at(-1)[3],'end',id)
  for(const [i,l] of ledges.entries()){
   assert(l.x>=0&&l.x+l.w<=width&&l.w>=120&&l.y>=100&&l.y<=655,id+' invalid bounds '+i)
   for(let k=i+1;k<ledges.length;k++){
    const b=ledges[k]
    if(l.x<b.x+b.w&&b.x<l.x+l.w&&Math.abs(l.y-b.y)<140)issues.push(id+' overlap '+i+' / '+k)
   }
  }
  for(const l of safety){
   const dest=path[l.to]
   if(!dest){issues.push(id+' missing return at '+l.x);continue}
   const dir=dest.x+dest.w/2>l.x+l.w/2?1:-1
   const launch=dir>0?Math.min(l.x+l.w-24,dest.x+16):Math.max(l.x+24,dest.x+dest.w-16)
   const goal=dir>0?dest.x+60:dest.x+dest.w-60
   // Check from rest using the same acceleration, braking and jump as Journey.
   body.reset(launch,l.y-24);body.step(width,ledges)
   assert.equal(body.support,l,id+' unsupported recovery launch')
   body.leap(false)
   for(let frame=0;frame<80;frame++){
    const move=(goal-body.center.x)*dir>28
    const dv=(move?3100:2130)/60
    const delta=(move?365*dir:0)-body.velocity.x
    body.setVelocityX(body.velocity.x+Math.max(-dv,Math.min(dv,delta)))
    if(frame===22&&l.y-dest.y>130&&id!=='C1-01')body.leap(true)
    body.step(width,ledges)
    body.sustain(true)
    if(body.support)break
   }
   if(body.support!==dest)issues.push(id+' unreachable return '+l.x+' -> '+l.to)
   else recoveries++
  }
 }
 assert.equal(recoveries,9)
 console.log('Geometry:',Object.keys(routes).length,'routes,',recoveries,'returns passed')
 if(issues.length)console.log(issues.join('\n'))
 if(!process.argv.includes('--audit'))assert.equal(issues.length,0)
}
run().catch(error=>{console.error(error.message);process.exitCode=1})
