// Input-only replay of both campaign routes.
const {stripTypeScriptTypes}=require('node:module')
const fs=require('node:fs'),assert=require('node:assert/strict')
const artFiles=require('../tools/resources.cjs').indexResources('art')
const story=require('../design/narrative/story.json')
const {audit,report}=require('./route-audit.cjs')
const routes=require('../assets/resources/data/campaign.json')
const read=f=>fs.readFileSync(__dirname+'/../assets/scripts/'+f,'utf8')
const moduleURL=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
function compile(name){
 return stripTypeScriptTypes(read(name+'.ts')).replace(/from '\.\/(Motion|Stage|Encounter|Explore|Fauna|Progress)'/g,(_,k)=>"from '"+moduleURL(compile(k))+"'")
}
function fightBird(game,tick,status){
 const s=game.level,{b,z,bird:a}=s,dx=()=>b.center.x,check=assert
 const modes=new Set()
 for(let n=0;n<14200&&a.life;n++){
  const m=a.mode,t=a.clock
  modes.add(m)
  if(a.phase==='shift')check(!a.shots.length,'uncleared shift')
  let go=0,jump=false,f=false
  const toward=target=>Math.abs(target-dx())<23?0:Math.sign(target-dx())
  if(m==='rest'){
   const target=a.tx+(a.tx>914?-113:113)
   go=toward(target)
   if(!go&&Math.sign(a.tx-dx())!==s.face)go=Math.sign(a.tx-dx())
   f=s.rest<=0&&(s.casting?!s.chargeReady||Math.abs(dx()-a.img.x)>175||Math.abs(dx()-a.img.x)<64||b.bottom<465||t<.32:!game.keys.pulse)
  }else if(m==='wildfire')go=toward(a.special.x)
  else if(m==='undertow')jump=!a.special.upper&&t>1.18&&t<1.48
  else if(m==='prism'){
   const target=a.special.x+(a.special.x<895?110:-110)
   go=toward(target)
   if(!go&&Math.sign(a.special.x-dx())!==s.face)go=Math.sign(a.special.x-dx())
   f=!a.special.answered&&s.rest<=0&&t<1.24&&(s.casting?!s.chargeReady||Math.abs(target-dx())>32:!game.keys.pulse)
  }else if(m==='dive')go=toward(a.target+(a.target<895?138:-138))
  else if(m==='fall')go=toward(a.first+(a.first<895?-123:123))
  else if(m==='jet'||m==='anchor')go=toward(a.target+(a.target<895?155:-155))
  else if(m==='sweep')jump=t>1.32&&t<1.38
  else if(m==='summon'&&t>1.82)go=toward(a.to+(a.to<895?172:-172))
  else if(m==='roam')go=toward(z===2&&a.tier===1?683:885)
  if(m==='barrage'&&a.row===0)go=toward(a.lockX+(a.lockX<895?122:-122))
  if(['slam','shuttle','embers'].includes(m)||m==='barrage'&&a.row===1){
   const bolt=a.shots.find(q=>((dx()-q.x)*Math.sign(q.vx))>0&&Math.abs(dx()-q.x)<169)
   jump=!!bolt
   if(m==='slam'&&t>a.span-.74)go=toward(a.start+(a.start>900?-233:233))
  }
  status(m+' hp '+a.life+' boss '+Math.round(a.img.x)+' t '+t.toFixed(1))
  tick(go,jump,f)
 }
 return modes
}
function fightStag(game,tick,status){
 const s=game.level,b=s.b,dx=()=>b.center.x
for(let n=0;n<16600&&s.stag.life;n++){
  const shot=s.stag.shots.find(p=>!p.back&&(p.x-dx())*p.vx<=0)
  const owl=s.pack.find(m=>m.summoned&&!m.gone)
  const target=owl?owl.px-35:315
  const evade=s.stag.mode==='eclipse'&&s.stag.clock>.91&&s.stag.clock<1.24||shot&&!shot.gold&&Math.abs(shot.x-dx())<151
  const parry=shot?.gold&&!shot.upper&&Math.abs(shot.x-dx())<257
  const fight=owl&&Math.abs(owl.px-dx())<65
  status(s.stag.mode+' life '+s.stag.life+' allies '+s.pack.filter(m=>!m.gone).length)
  tick(Math.abs(dx()-target)>21?Math.sign(target-dx()):0,evade||fight&&b.blocked.down,parry||fight&&!s.rest&&n%4===0)
}
}
const source=compile('Journey')
const paths={
 'C1-01':[[1,2,3,2,1,0],[4,5,6,5,4,0]],
 'C1-02':[[1,2,3,7],[4,5,6,7]],
 'C1-04':[[1,2,3,4,5],[6,7,8,9,5]],
 'C2-01':[[1,2,3,4],[5,6,7,8,4]],
 'C2-02':[[1,2,3,4,12,13,14,8],[9,10,11,4,5,6,7,8]],
 'C2-04':[[1,2,3,4,5],[6,7,8,9,5]],
 'C3-01':[[1,2,3,4],[5,6,7,8,9,4]],
 'C3-03':[[1,2,3,4,5],[6,7,8,9,5]],
 'C3-04':[[1,2,3,4,3,2,1,0,5,6,7,8,7,6,5,0],[5,6,7,8,7,6,5,0,1,2,3,4,3,2,1,0]],
 'M1':[[1,2,3,4,7,6,5,0],[5,6,7,4,3,2,1,0]],
 'M2':[[1,2,3,4],[5,6,7,4]],
 'M3':[[1,2,3,4,5],[6,7,8,9,5]],
 'C1-03':[[1,2,3,4,5,6,7,8,9,10,11,12,13,15],[14,16,17,18,19,10,11,12,13,15]],
 'C2-03':[[1,2,5,6,10,9],[3,4,7,8,11,9]],
 'C3-02':[[1,2,3,4,8,9,10,11,16,17,18,12],[5,6,7,4,13,14,15,11,19,20,21,12]]
}
function enterDoor(game,tick){
 const s=game.level,room=s.area||s.passage||s
 const door=room===s?s.objects.find(o=>o.l===s.b.support).door:room.door
 assert.equal(door.frame.texture,'doorFrame'+s.c.region)
 assert.equal(door.leaf.texture,'doorLeaf'+s.c.region)
 assert(door.frame.visible&&door.frame.displayWidth===96&&door.frame.displayHeight===112)
 assert.equal(door.leaf.swingY,0)
 tick(0,false,true)
 if(!game.data.reduced){
  assert(s.openingDoor)
  for(let i=0;i<9;i++)tick()
  assert(door.leaf.swingY>0&&door.leaf.swingY<84)
  for(let i=0;i<9;i++)tick()
  assert(!s.openingDoor)
 }
}
function roomControls(game,tick){
 const s=game.level,b=s.b
 const dx=()=>b.center.x
 function go(i){
  const p=s.area,a=p.tiles[p.run.at],d=p.tiles[i]
  if(p.mirrors&&a.role==='mirror'&&!p.ctx.record.broken){
   for(let j=0;j<2;j++){
    tick();tick(0,false,true)
    for(let n=0;n<58;n++)tick()
   }
   assert(p.ctx.record.broken&&p.run.at===a.i)
  }
  const sign=Math.sign(d.cx-a.cx),edge=a.cx+sign*(a.w/2-23)
  for(let n=0;n<100&&sign*(edge-dx())>0;n++)tick(sign)
  if(a.role==='switch'){tick(0,false,true);tick()}
  if(a.role==='ice'||a.role==='echo'){
   for(let n=0;n<130&&!p.ctx.record.broken;n++)tick(0,false,a.role==='echo'&&n%17===1)
   assert(p.ctx.record.broken)
  }
  for(let n=0;n<12&&p.stun>0;n++)tick()
  const dash=p.plan.boost&&a.i===0&&i===1
  const glide=p.plan.glide&&a.i===0&&i===1
  for(let n=0;n<230;n++){
   game.key('dash',!!dash&&n===16)
   tick(sign*(d.cx-dx())>26?sign:0,!!glide||n<(d.y>=a.y?10:13)&&d.y<a.y+100||a.y-d.y>135&&(game.data.feather?n>=21&&n<34:n<18))
   if(n>6&&b.blocked.down)break
  }
  if(p.run.at!==i)throw Error(s.c.stageID+' room '+a.i+' to '+i+' landed '+p.run.at+' at '+Math.round(dx())+','+Math.round(b.bottom))
 }
 function exit(){
  const p=s.area
  if(p.plan.rope){
   tick();tick(0,false,true)
   for(let n=0;n<60;n++)tick()
  }
  for(let n=0;n<90&&Math.abs(p.door.x-dx())>26;n++)tick(Math.sign(p.door.x-dx()))
  assert(p.doorReady&&s.area===p)
  tick()
  assert.equal(s.area,p)
  enterDoor(game,tick)
  assert(!s.area)
  tick()
 }
 return {go,exit}
}
async function checkFauna(){
 const {Stage,gait}=await import(moduleURL(compile('Stage')))
 {
  const img=new Stage().add.image(0,0,'m0'),s={},v={x:0,y:0}
  const b={blocked:{down:true},velocity:v,center:{x:55}}
  function play(vx,vy,down,face=1){
   v.x=vx;v.y=vy;b.blocked.down=down;gait(s,img,b,0,1/60,face)
   return img.actionFrame-64
  }
  play(0,0,true);assert.equal(play(60,0,true),0)
  play(340,0,true);assert.equal(play(280,0,true,-1),5)
  play(0,770,false);assert.equal(play(0,0,true),7)
  play(0,360,false);assert.equal(play(0,0,true),6)
  s.pickup={life:1.9};assert.equal(play(0,0,true),14)
  s.gliding=true;assert.equal(play(50,100,false),8)
  s.stun=.1;assert.equal(play(0,0,true),-65)
 }
 const {ranked,coordinate,knightBase,knightFrames,grade,fauna,sheets,stepEnemy,stagger,scatter,resetEnemy}=await import(moduleURL(compile('Fauna')))
 const {pulseFrames}=await import(moduleURL(compile('Encounter')))
 assert.equal(new Set(pulseFrames.map(a=>a.join(','))).size,4)
 for(const beats of pulseFrames){
  assert.equal(beats.length,5)
  assert.equal(beats.reduce((a,b)=>a+b),261)
  assert(Math.min(...beats)>=45)
 }
 const mainRanks=new Set()
 let pairs=0
 for(const c of Object.values(routes))for(const [i,k,speed,rank='normal',partner] of c.enemies){
  mainRanks.add(rank)
  assert(ranked(c.tier,speed,rank).hp>0)
  if(rank==='knight')assert([4,8].includes(k))
  if(c.notes?.keys.some(([type,j])=>type==='guard'&&j===i))assert(rank==='normal'&&partner==null)
  if(rank==='lord')assert(partner!=null)
  if(partner==null)continue
  assert(fauna[partner]&&partner!==k&&c.steps[i][1]>=480)
  const group=[k,partner].map((kind,n)=>({kind,...ranked(c.tier,speed,n?'normal':rank),
   px:c.steps[i][1]*(n?.28:.72),py:500-fauna[kind][4],phase:'watch'}))
  const center={x:c.steps[i][1]*.5,y:460}
  coordinate(group,center)
  assert(!group[0].wait&&group[1].wait)
  assert.equal(group[1].rally,rank==='lord')
  Object.assign(group[0],{phase:'mark',timer:.6,span:1})
  coordinate(group,center);assert(!group[1].wait)
  group[0].phase='hurt';coordinate(group,center);assert(!group[1].rally)
  pairs++
 }
 assert.equal(mainRanks.size,6);assert.equal(pairs,15)
 console.log('OK 15 staggered pairs, 6 ranks and 4 distinct boss rhythms')
 const classes=new Set(),allKinds=new Set()
 for(const c of Object.values(routes)){
  assert.equal(c.explore.foes.length===0,c.index>=14,'memories stay peaceful')
  for(const [i,k,rank='normal'] of c.explore.foes){
   const [x,y,w,role]=c.explore.tiles[i]
   assert(!role&&!c.explore.lift.includes(i))
   if(rank==='knight')assert([4,8].includes(k))
   classes.add(rank);allKinds.add(k)
  }
 }
 assert.equal(classes.size,6);assert.equal(allKinds.size,10)
 const chief={...ranked(2,1,'lord'),px:0,py:0,phase:'mark',timer:1,span:1}
 const ally={...ranked(2,1),px:300,py:0}
 coordinate([chief,ally]);assert(ally.wait&&ally.rally&&ally.speed>ally.baseSpeed)
 chief.dead=true;coordinate([chief,ally]);assert(!ally.wait&&!ally.rally&&ally.speed===ally.baseSpeed)
 const ranks=[0,1,2].map(tier=>grade(tier,1))
 for(const i of [1,2]){
  const elite=grade(i,1,true)
  assert.equal(elite.maxHp,ranks[i].maxHp*6)
  for(const key of ['maxHp','speed','power'])assert(ranks[i][key]>ranks[i-1][key])
 }
 const armor=fs.readFileSync(artFiles.get('knights'))
 assert.equal(knightFrames.length,12)
 for(const [x,y,w,h] of knightFrames)assert(x>=0&&y>=0&&x+w<=armor.readUInt32BE(16)&&y+h<=armor.readUInt32BE(20))
 for(const kind of [4,8])for(const sign of [-1,1]){
  const stage=new Stage(),g=stage.add.graphics(),img=stage.add.image(500,450,'knights')
  const m={x:500,y:500-fauna[kind][4]*1.5,kind,img,i:0,l:{x:100,y:500,w:800},...grade(1,1,true)}
  const b={center:{x:500+sign*700,y:468},bottom:500,velocity:{x:0,y:0}}
  const poses=new Set(),base=knightBase+(kind===4?0:6)
  resetEnemy(m)
  for(let n=0;n<230;n++){
   if(n===60)b.center.x=500+sign*120
   if(n===225)stagger(m,b.center.x)
   stepEnemy(m,b,g.clear(),n/60,1/60,()=>{})
   assert.equal(img.flipX,m.face>0)
   poses.add(img.pose-base)
  }
  assert.deepEqual([...poses].sort(),[0,1,2,3,4,5])
  const count=stage.actors.length
  scatter(stage,img,b.center.x,kind)
  assert.equal(stage.actors[count].pose,base+5)
 }
 // Alternate attacks on both sides. The target must not track a player
 // who changes direction after the cue, and stagger cancels active damage.
 const choices=new Set()
 for(const [kind,[dx,dy,v]] of [[97,-92,0],[142,95,-270],[74,0,0],[263,0,0],[107,-96,0],
   [152,119,0],[138,-83,0],[242,20,0],[298,0,0],[242,77,335]].entries())for(const side of [-1,1]){
  const stage=new Stage(),g=stage.add.graphics(),img=stage.add.image(500,410,'fauna')
  const m={kind,img,i:0,x:500,y:500-fauna[kind][4],l:{x:65,w:870,y:500},...grade(1,1)}
  const b={center:{x:m.x+side*dx,y:m.y+dy},bottom:m.y+dy+24,velocity:{x:v*side,y:0}}
  let tick=0,hits=0
  const step=()=>stepEnemy(m,b,g.clear(),tick++/60,1/60,()=>hits++)
  resetEnemy(m);step()
  assert.equal(m.phase,'read','conditional attack '+kind)
  choices.add(m.move)
  const target=[m.tx,m.ty,m.face]
  b.center.x=500-side*330
  while(m.phase==='read'&&tick<90){
   step()
   assert.deepEqual([m.tx,m.ty,m.face],target)
   assert(!hits&&g.commands.length)
  }
  assert.equal(m.phase,'counter')
  const shots=new Set()
  while(m.phase==='counter'&&tick<210){step();for(const p of m.bolts)shots.add(p)}
  assert.equal(m.phase,'rest')
  assert.equal(shots.size,[0,1,0,0,3,2,0,0,0,2][kind])
  b.center.x=m.x+side*dx
  while(m.phase!=='mark'&&tick<420)step()
  assert.equal(m.phase,'mark')
  resetEnemy(m);step();assert.equal(m.phase,'read')
  stagger(m,500);step();assert.equal(m.phase,'hurt');assert.equal(m.move,'')
 }
 assert.equal(choices.size,10)
 console.log('OK ten alternate attacks, mirrored locks, cancellations and no repeats')
 const frames=new Set()
 for(const [index,boxes] of sheets.entries()){
  const png=fs.readFileSync(artFiles.get('critters'+(index?'B':'A')))
  for(const [x,y,w,h] of boxes)assert(x>=0&&y>=0&&x+w<=png.readUInt32BE(16)&&y+h<=png.readUInt32BE(20))
 }
 for(const [kind,f] of fauna.entries())for(const sign of [-1,1]){
  const stage=new Stage(),g=stage.add.graphics(),img=stage.add.image(500,500-f[4],'fauna')
  const m={x:500,y:500-f[4],kind,img,i:0,l:{x:100,y:500,w:800},speed:1}
  const b={center:{x:500+sign*660,y:468},bottom:500,velocity:{x:0,y:0}}
  let tick=0,damage=0
  const step=()=>{
   stepEnemy(m,b,g.clear(),tick++/60,1/60,()=>damage++)
   assert.equal(img.flipX,m.face>0)
   if(img.pose>=34)frames.add(img.pose)
  }
  resetEnemy(m)
  for(let n=0;n<40;n++)step()
  assert.equal(m.face,sign)
  b.center.x=500-sign*660;step()
  assert.equal(m.face,-sign)
  b.center.x=500+sign*135;step()
  assert.equal(m.phase,'mark');assert.equal(m.face,sign)
  assert(img.displayWidth>45&&img.displayWidth<150)
  b.center.x=500-sign*90
  while(m.phase==='mark'&&tick<130){step();assert.equal(m.face,sign)}
  assert.equal(m.phase,'strike')
  while(m.phase==='strike'&&tick<200){
   b.center.x=m.px-sign*69
   step()
  }
  assert.equal(m.phase,'chain',f[1])
  assert.equal(m.face,-sign)
  b.center.x=m.px+sign*70
  while(m.phase==='chain'&&tick<260){step();assert.equal(m.face,-sign)}
  assert.equal(m.phase,'follow')
  if([1,2,4,5,6,9].includes(kind))assert(m.bolts.some(p=>p.vx*sign<0))
  const start=m.px,hits=damage
  stagger(m,b.center.x)
  for(let n=0;n<18;n++)step()
  assert.equal(m.phase,'hurt');assert.equal(damage,hits);assert.equal(m.bolts.length,0)
  assert((m.px-start)*sign<0);assert.equal(m.face,sign)
  const count=stage.actors.length
  scatter(stage,img,b.center.x,kind)
  stage.advance(110);assert((stage.actors[count].x-img.x)*sign<0)
  stage.advance(310);assert.equal(stage.actors.length,count)
  resetEnemy(m);assert(!m.wounded)
 }
 assert.equal(frames.size,40)
 console.log('OK 10 species, 40 action frames, left/right tells, follow-ups, interruption and recoil')
}
async function run(){
 await checkFauna()
 const {bladeStatus}=await import(moduleURL(compile('Stage')))
 const {Motion}=await import(moduleURL(compile('Motion')))
 const {Passage}=await import(moduleURL(compile('Stage')))
 for(const direction of [-1,1])for(const reduced of [false,true]){
  for(const mode of ['pursuit','thorn','flood','collapse']){
   const p=new Passage({mode,lamp:1,bridges:[],rest:3,path:[[640-direction*320,500],[640,500],[640+direction*320,410]]},'forest',4,.385,0)
   const b=new Motion()
   p.index=1;p.reset(b)
   const step=()=>p.step(b,0,false,true,reduced,()=>{})
   if(mode==='pursuit'){
    const start=p.beast.x
    assert.equal(start,640-direction*590)
    for(let n=0;n<80;n++)step()
    assert(Math.abs(p.beast.x-start-direction*444)<.001)
    assert(!p.feedback)
    // Clear its jaws vertically, then test contact at the same horizontal position.
    b.reset(640-direction*66,350);step()
    assert(!p.feedback)
    b.reset(640-direction*66,476);step()
    assert.equal(p.beast.x,start)
   }else{
    for(let n=0;n<135&&!p.feedback;n++)step()
   }
   assert.equal(p.feedback,mode);assert.equal(p.index,1)
   if(reduced)assert.equal(p.cam.rumble,0)
   else assert(p.cam.rumble>0)
   if(mode==='thorn'){
    const wait=p.feedbackTime
    step();assert(p.feedbackTime<wait&&p.weak>0)
   }
  }
 }
 console.log('OK left/right pursuit, saw, flood and broken landing feedback with reduced motion on/off')
 const height=frames=>{
  const b=new Motion();b.reset(100,500);b.leap(false)
  let top=500
  for(let n=0;n<60;n++){b.step(500,[]);b.sustain(n<frames);top=Math.min(b.center.y,top)}
  return Math.round(500-top)
 }
 const heights=[0,6,17,60].map(height)
 assert(heights[0]<60&&heights[3]<180&&heights[3]>155)
 assert(heights[0]<heights[1]&&heights[1]<heights[2]&&heights[2]===heights[3])
 console.log('Jump heights',heights)
 const {createJourney}=await import(moduleURL(source))
 for(const side of [-1,1]){
  const demo=createJourney({read:()=>null,write:()=>{}},story,routes)
  demo.start()
  for(let i=0;i<60;i++)demo.step()
  const s=demo.level,m=s.pack[0]
  s.face=side
  m.x=m.px=s.b.center.x+side*80;m.y=m.py=s.b.center.y
  const tap=()=>{demo.key('pulse',true);demo.step();demo.key('pulse',false);demo.step()}
  tap()
  assert.equal(m.phase,'hurt');assert(!m.gone)
  assert(s.recovery>0&&s.rest>s.recovery)
  for(let i=0;i<30;i++)demo.step()
  tap();assert(m.gone);assert(!m.img.visible)
 }
 for(const side of [-1,1])for(const incoming of [true,false]){
  const game=createJourney({read:()=>null,write:()=>{}},story,routes)
  game.start();for(let n=0;n<65;n++)game.step()
  const s=game.level,m=s.pack[0],b=s.b
  m.x=m.px=b.center.x+side*236;m.py=m.y=b.center.y-10;s.face=side
  m.bolts=[{x:b.center.x+side*86,y:b.center.y-10,vx:side*(incoming?-310:310),vy:0,life:1}]
  game.key('pulse',true);game.step();game.key('pulse',false);game.step()
  assert.equal(!!m.gone,incoming)
  assert.equal(s.counter>0,incoming)
 }
 for(const front of [true,false]){
  const game=createJourney({read:()=>null,write:()=>{}},story,routes)
  game.start();for(let n=0;n<65;n++)game.step()
  const s=game.level,m=s.pack[0]
  Object.assign(m,{knight:true,kind:4,face:front?-1:1,phase:'mark',span:1,timer:1,hp:84,maxHp:84,
   x:s.b.center.x+80,px:s.b.center.x+80,py:s.b.center.y,tx:s.b.center.x,ty:s.b.center.y})
  game.key('pulse',true);game.step();game.key('pulse',false);game.step()
  assert.equal(m.hp,front?84:79)
  assert.equal(m.phase,front?'mark':'hurt')
 }
 for(const reduced of [false,true]){
  const game=createJourney({read:()=>null,write:()=>{}},story,routes)
  game.start()
  for(let i=0;i<60;i++)game.step()
  game.toHome()
  Object.assign(game.data,{cleared:['C1-01','C1-02'],active:0,stage:'C1-03',zone:2,checkpoint:2,lantern:routes['C1-03'].checkpoints[0],reduced})
  game.start()
  const s=game.level
  const tick=()=>{if(game.menu?.kind==='story')game.menu.cancel();game.step()}
  for(let i=0;i<25;i++)tick()
  s.immune=30
  const f=s.fragile[0],m=s.shifts.find(m=>m.l.kind==='flip')
  const stand=l=>s.b.reset(l.x+l.w/2,l.y-24)
  stand(f.l);tick()
  assert.equal(f.phase,'cracking')
  for(let i=0;i<150&&f.l.enabled;i++)tick()
  assert(!f.l.enabled&&!f.l.land.visible)
  assert.equal(s.actors.filter(a=>a.slice>=0).length,reduced?0:6)
  stand(s.c.path[2])
  for(let i=0;i<170;i++)tick()
  assert(f.l.enabled&&f.l.land.visible&&!s.actors.some(a=>a.slice>=0))
  stand(m.l);tick()
  for(let i=0;i<165&&m.l.enabled;i++)tick()
  assert(!m.l.enabled&&m.l.land.hinge>=89)
  stand(s.c.path[2])
  for(let i=0;i<85;i++)tick()
  assert(m.l.enabled&&m.l.land.hinge===0)
 }
 const mem=new Map(),wardens={2:true,6:true,9:true},guardian=13
 const host={read:k=>mem.get(k),write:(k,v)=>mem.set(k,v)}
 // The native and old preview keys must never share writes.
 const saveKey='dancingstar-native-v3'
 // Test the highlighted launch strip through both input paths. Set up the
 // starting pose only, then drive the real movement and collision loop.
 for(const touch of [false,true])for(const reduced of [false,true])for(const offset of [98,66,24,4]){
  const slot={stage:'C1-01',cleared:[],active:0,reduced}
  const game=createJourney({read:()=>JSON.stringify(slot),write(){},touch},story,routes)
  game.start()
  if(game.menu?.kind==='story')game.menu.cancel()
  const s=game.level,b=s.b,{spring}=s.grove
  s.grove.cut=true
  b.reset(spring.x+spring.w-offset,spring.y-24)
  game.step()
  assert.equal(b.support,spring)
  if(touch)game.joystick(1,0)
  else game.key('right',true)
  for(let i=0;i<80;i++){
   game.key('jump',i===0)
   game.step()
   if(i>3&&b.support)break
  }
  assert(!game.data.feather&&s.grove.lifted)
  assert.equal(b.support?.i,s.c.plan.explore.start,'spring at '+offset)
 }
 console.log('OK spring strip: 4 offsets, key and stick, motion on/off')
 {
  const {readProgress}=await import(moduleURL(compile('Progress')))
  const previous={
   'C1-03':[2,6,10,11,18,25,31,38,45,47,54,61,67,73],
   'C1-04':[0,2,4,6,13,19,21,28,35,42,49,55],
   'C2-01':[2,6,8,15,22,29,35,41,43,50,57,64],
   'C2-02':[2,7,9,10,16,22,29,31,38,44,50,57,64,71],
   'C2-03':[4,6,7,14,21,27,34,36,43,50,57,63,69],
   'C2-04':[1,4,7,8,15,21,23,30,37,44,50,57,64,71],
   'C3-01':[1,3,4,7,14,20,27,33,35,42,48,55,62],
   'C3-02':[2,7,9,11,17,24,31,33,40,46,52,59,66,72],
   'M1':[5,7,14,16,23,30,36],
   'M2':[3,6,13,19,26,28,35,42],
   'M3':[1,4,11,17,19,26,32,39],
   'C1-02':[2,8,12,18,25,31,33,40,47,53,60,67],
   'C3-03':[0,2,4,6,8,11,17,24,31,38,40,47,54,60,66,73,80],
   'C3-04':[2,3,5,12,19,25,31,37,44,51,58]
  }
  for(const [id,indices] of Object.entries(previous)){
   const route=routes[id]
   const lamps=route.steps.flatMap((t,i)=>t[3]==='lamp'?[i]:[])
   assert.equal(lamps.length,indices.length)
   for(const [i,checkpoint] of indices.entries()){
    const lantern=route.checkpoints[i]
    const ticket={stage:id,zone:route.index,active:0,lantern,checkpoint}
    const turn=route.course.turns.find(t=>t.lamp===lamps[i])
    if(turn)Object.assign(ticket,{pendingPass:lantern,passStep:2})
    const load=v=>readProgress({read:k=>k===saveKey?JSON.stringify(v):null},routes)
    const restored=load({...ticket,cleared:Object.keys(routes),returnSave:ticket})
    assert.equal(restored.checkpoint,lamps[i])
    assert.deepEqual(restored.returnSave,{...ticket,checkpoint:lamps[i]})
    assert.deepEqual(load(restored).returnSave,restored.returnSave)
   }
  }
  console.log('OK previous lamps and return tickets including active passages',Object.values(previous).flat().length)
 }
 // Resume in the belfry with two old keys. Seek the last note, return to
 // the same tile and take the drained shortcut without crossing a passage.
 for(const touch of [false,true]){
  const id='C1-02',known=['swing-3','guard-22']
  const slot={stage:id,cleared:['C1-01'],active:0,lantern:'bells',checkpoint:8,
   melodies:{[id]:known},visit:{id,at:4,keys:[]},reduced:touch}
  const store=new Map([[saveKey,JSON.stringify(slot)]])
  const io={read:k=>store.get(k),write:(k,v)=>store.set(k,v),touch}
  const game=createJourney(io,story,routes)
  game.start()
  const s=game.level,b=s.b
  const tick=(dir=0,j=false,f=false)=>{
   if(game.menu?.kind==='story')game.menu.cancel()
   if(touch)game.joystick(dir,0)
   else {game.key('left',dir<0);game.key('right',dir>0)}
   game.key('jump',j);game.key('pulse',f);game.step()
  }
  for(let n=0;n<30;n++)tick()
  const high=s.area.waterY
  assert(!s.basin.portal.img.visible)
  tick(0,false,true);tick()
  assert.equal(s.hunt.key,'perch-35')
  const resume=createJourney(io,story,routes)
  resume.start()
  assert.equal(resume.level.area.run.at,4)
  assert.deepEqual(resume.data.melodies[id],known)
  for(let i=s.cp;i<s.hunt.i;i++){
   const a=s.c.path[i],d=s.c.path[i+1]
   for(let n=0;n<110&&b.center.x<a.x+a.w-23;n++)tick(s.axis)
   for(let n=0;n<90;n++){
    tick(b.center.x<d.x+42?s.axis:0,n<18)
    if(n>5&&b.blocked.down)break
   }
   assert.equal(b.support?.i,i+1)
  }
  tick(0,false,true);tick()
  assert(s.area&&s.area.run.at===4&&s.area.waterY>high&&s.melody.open)
  assert.deepEqual(createJourney(io,story,routes).data.melodies[id],[...known,'perch-35'])
  const {go,exit}=roomControls(game,tick)
  go(0);tick();tick(0,false,true)
  for(let n=0;n<65;n++)tick()
  assert.equal(s.area.run.at,7)
  exit()
  assert.equal(s.cp,s.melody.gate.i)
  assert(s.basin.portal.img.visible&&s.hasWing&&!s.passage)
  assert.equal(game.data.lantern,'trail-C1-02-12')
 }
 console.log('OK bell tower: 2/3 reload, seek, drain and exit via lift')
 {
  const id='C1-02'
  const save={stage:id,lantern:'trail-C1-02-12',cleared:['C1-01'],active:0,melodies:{[id]:['swing-3','guard-22']}}
  const game=createJourney({read:k=>k===saveKey?JSON.stringify(save):null,write(){},touch:true},story,routes)
  game.start()
  const s=game.level,b=s.b
  const tick=(dir=0,j=false,p=false)=>{
   if(game.menu?.kind==='story')game.menu.cancel()
   game.joystick(dir,0);game.key('jump',j);game.key('pulse',p);game.step()
  }
  for(let i=0;i<50;i++)tick()
  tick(0,false,true)
  for(let i=0;i<35;i++)tick()
  assert.equal(s.hunt.key,'perch-35')
  assert.equal(s.noteGuide().dir,-1)
  assert.match(s.noteGuide().hint,/左上/)
  const jumpTo=(from,to)=>{
   const a=s.c.path[from],d=s.c.path[to],sign=Math.sign(d.x-a.x)
   const edge=a.x+(sign>0?a.w-23:23),end=d.x+(sign>0?70:d.w-70)
   for(let i=0;i<145&&sign*(edge-b.center.x)>0;i++)tick(sign*s.axis)
   for(let i=0;i<120;i++){
    tick(sign*(end-b.center.x)>30?sign*s.axis:0,i<18)
    if(i>7&&b.blocked.down)break
   }
   assert.equal(b.support?.i,to)
  }
  // Cross the perch without using Blade. The next door must retry, not advance.
  const start=s.cp,door=s.nextTurn.lamp
  assert.equal(s.hunt.i,start+2)
  for(let i=start;i<door;i++)jumpTo(i,i+1)
  for(let i=0;i<88;i++)tick(-1,i<17)
  assert.equal(b.support.i,door)
  assert.equal(s.noteGuide().dir,0)
  assert.equal(s.doorLabel,'返回寻音起点')
  assert(s.doorReady)
  tick(0,false,true)
  for(let i=0;i<60;i++)tick()
  assert.equal(b.support.i,start)
  assert.equal(game.data.lantern,save.lantern)
  assert(!game.data.pendingPass&&!s.passage)
  assert.equal(s.melody.notes.filter(n=>n.lit).length,2)
  jumpTo(start,start+1);jumpTo(start+1,start+2)
  assert.equal(s.noteGuide().dir,0)
  assert.match(s.noteGuide().hint,/扇刃/)
  tick(0,false,true);tick()
  assert(!s.hunt&&s.melody.open&&s.cp===s.melody.gate.i)
  assert.equal(game.data.lantern,save.lantern)
  console.log('OK touch: C1-02 missed perch, retry door from boundary, chord complete')
 }
 mem.set('lumentide1','old')
 mem.set('lumentide-phase1-preview1','preview')
 {
  const control=await import(moduleURL(compile('Controls')))
  for(const [w,h] of [[960,540],[3084,1872],[1280,1024],[1600,900],[2560,1080],[2340,1080],[1080,2340]]){
   const zoom=control.coverScale(w,h),fit=Math.min(w/1280,h/720)
   assert(1280*zoom*fit>w&&720*zoom*fit>h)
   const view=control.worldExtent(w,h)
   for(const [iw,ih,x,y,origin] of [[2208,736,0,-2,0],[2208,736,-928,-14,0],[2160,720,640,360,.5],[1280,720,640,360,.5]]){
    const frame=control.fitPanorama(view,iw,ih,x,y,origin,origin)
    const left=frame.x-origin*iw*frame.k,top=-frame.y-origin*ih*frame.k
    assert(left<=-view.w/2-11&&left+iw*frame.k>=view.w/2+11)
    assert(top<=-view.h/2-11&&top+ih*frame.k>=view.h/2+11)
   }
  }
  assert(Number.isFinite(control.coverScale(0,0)))
  const {axis,stickOrigin,touchLayout,actionAt,padDirection,spatialNext,cameraOffset}=control
  for(const leftHand of [false,true])for(const largeButtons of [false,true]){
   const settings={leftHand,largeButtons,floating:true}
   const layout=touchLayout(settings)
   for(const [name,[x,y,r]] of Object.entries(layout)){
    assert(x-r>0&&x+r<1280&&y-r>0&&y+r<720)
    assert.equal(actionAt(layout,x,y,()=>true),name)
    assert.equal(actionAt(layout,x,y,k=>k!==name),'')
    assert.equal(actionAt(layout,x+r-1,y,()=>true),name)
   }
   assert.equal(stickOrigin(settings).x,leftHand?1125:155)
   assert.deepEqual(stickOrigin(settings,leftHand?1270:10,690),{x:leftHand?1184:96,y:624})
  }
  assert.deepEqual(axis(.1,-.08,.18),{x:0,y:0})
  assert.deepEqual(axis(2,0,.18),{x:1,y:0})
  assert.equal(padDirection(0,-.9,''),'down')
  assert.equal(padDirection(0,-.5,'down'),'down')
  assert.equal(padDirection(0,0,'down'),'')
  const hits=[{x:10,y:20},{x:200,y:20},{x:10,y:90},{x:200,y:90}]
  assert.equal(spatialNext(hits,0,'right'),1)
  assert.equal(spatialNext(hits,1,'down'),3)
  assert.equal(spatialNext(hits,3,'left'),2)
  const still={x:0,y:0}
  assert.deepEqual(cameraOffset(still,1,NaN,.1,1),still)
  let tilt=still
  for(let i=0;i<90;i++)tilt=cameraOffset(tilt,200,-200,1/60,1)
  assert(tilt.x>16&&tilt.x<=17&&tilt.y>=-9&&tilt.y<0)
  for(let i=0;i<120;i++)tilt=cameraOffset(tilt,0,0,1/60,0)
  assert.deepEqual(tilt,still)
  const saves=new Map(),mobile={touch:true,read:k=>saves.get(k),write:(k,v)=>saves.set(k,v)}
  const g=createJourney(mobile,story,routes)
  g.settings();g.menu.buttons[6][1]()
  for(let i=0;i<5;i++)g.menu.buttons[i][1]()
  const loaded=createJourney(mobile,story,routes)
  assert(loaded.data.leftHand&&loaded.data.largeButtons&&loaded.data.floating)
  assert.equal(loaded.data.tiltLevel,2)
  assert.equal(loaded.data.deadZone,2)
  saves.set(saveKey+'-backup',saves.get(saveKey))
  saves.set(saveKey,JSON.stringify({cleared:[],fireflies:42}))
  assert.equal(createJourney(mobile,story,routes).data.tiltLevel,2)
  const ios=createJourney({...mobile,ios:true},story,routes)
  ios.quit();assert.equal(ios.state,'home')
  let ends=0
  const windows=createJourney({...mobile,quit:()=>ends++},story,routes)
  windows.quit()
  const close=windows.menu.buttons[1][1]
  close();close()
  assert.equal(ends,1)
  console.log('OK touch layouts, stick drift, D-pad, motion damping, input settings, malformed save fallback and quit')
 }
 // Exercise storage through the same rotation code used by the native client.
 {
  const {writeProgress}=await import(moduleURL(compile('Progress')))
  let cells=0
  for(const [id,c] of Object.entries(routes)){
   const p=c.explore,at=1
   const lantern=c.checkpoints[c.steps.slice(0,p.start).filter(a=>a[3]==='lamp').length]
   const good={stage:id,lantern,active:0,cleared:Object.keys(routes),volume:.37,
    explored:{[id]:{seen:[0,at]}},visit:{id,at,keys:[]}}
   const backup=saveKey+'-backup',raw=JSON.stringify(good)
   const bad=[
    {explored:{[id]:{seen:null}}},{explored:{[id]:{seen:[p.tiles.length]}}},
    {visit:{id,at:-1,keys:[]}},{visit:{id,at,keys:{}}},
    {returnSave:{stage:id,zone:0,active:0,checkpoint:0,visit:{id,at,keys:null}}},
    {endings:42}
   ]
   if(p.cell){
    cells++
    bad.push({visit:{id,at,keys:[],inside:{at:0}}},{explored:{[id]:{seen:[],inner:{seen:null}}}})
   }
   for(const patch of bad){
    const broken={...good,volume:.8,...patch}
    const store=new Map([[saveKey,JSON.stringify(broken)],[backup,raw]])
    const io={read:k=>store.get(k),write:(k,v)=>store.set(k,v)}
    const game=createJourney(io,story,routes)
    assert.equal(game.data.volume,.37,id+' backup')
    game.save()
    assert.equal(store.get(backup),raw,id+' preserve intact backup')
    game.start();game.step()
    assert.equal(game.level.area.run.at,at,id+' restored landing')
    const saved=store.get(saveKey)
    assert.throws(()=>writeProgress(io,routes,broken))
    assert.equal(store.get(saveKey),saved)
    store.set(saveKey,JSON.stringify(broken));store.set(backup,'{')
    const repaired=createJourney(io,story,routes)
    assert.equal(repaired.data.stage,id)
    assert.equal(repaired.data.cleared.length,15)
    repaired.start();repaired.step();repaired.save()
    assert.equal(JSON.parse(store.get(saveKey)).stage,id)
    assert.equal(createJourney(io,story,routes).data.volume,.8)
   }
  }
  assert.equal(cells,6)
  console.log('OK native backup recovery, invalid writes and partial repair across 15 maps and 6 secrets')
 }
 {
  const backup=saveKey+'-backup'
  const clean={stage:'C2-01',lantern:routes['C2-01'].checkpoints[2],cleared:Object.keys(routes),active:0,volume:.31}
  const pair=(main,good)=>{
   const store=new Map([[saveKey,JSON.stringify(main)],[backup,JSON.stringify(good)]])
   const io={read:k=>store.get(k),write:(k,v)=>store.set(k,v)}
   return {store,io}
  }
  const restore=(bad,good)=>{
   const {store,io}=pair({...bad,volume:.99},good)
   const g=createJourney(io,story,routes)
   assert.equal(g.data.volume,.31)
   g.save()
   assert.deepEqual(JSON.parse(store.get(backup)),good,'do not rotate damaged slot')
   g.start();return g
  }
  let turns=0
  for(const [id,c] of Object.entries(routes)){
   const lamps=c.steps.flatMap((t,i)=>t[3]==='lamp'?[i]:[])
   const good={...clean,stage:id,lantern:c.checkpoints[1]}
   assert.equal(restore({...good,lantern:'not-a-lamp'},good).level.cp,lamps[1])
   for(const t of c.course.turns){
    const lamp=c.checkpoints[lamps.indexOf(t.lamp)]
    const ticket={...good,lantern:lamp,pendingPass:lamp,passStep:2,
     returnSave:{stage:'C2-01',zone:routes['C2-01'].index,checkpoint:8,active:0,lantern:clean.lantern}}
    assert.equal(restore({...ticket,passStep:t.path.length},ticket).level.passage.index,2)
    const broken={...ticket,returnSave:{...ticket.returnSave,checkpoint:99999}}
    const g=restore(broken,ticket)
    g.toHome();g.start();g.step()
    assert.equal(g.level.cp,8)
    const isolated=createJourney(pair(broken,undefined).io,story,routes)
    isolated.start();isolated.toHome();isolated.start();isolated.step()
    assert.equal(isolated.level.cp,8)
    turns++
   }
  }
  assert.equal(turns,43)
  const {store,io}=pair(clean,{...clean,volume:.2})
  const original=[...store]
  let blocked=true
  const g=createJourney({...io,read:k=>{if(blocked)throw Error('offline');return io.read(k)}},story,routes)
  assert.equal(g.saveStatus,'temporary')
  g.menu.buttons[1][1]();blocked=false
  g.start();g.language();g.save()
  assert.deepEqual([...store],original)
  g.toHome();g.menu.buttons[0][1]()
  assert.equal(g.data.stage,'C2-01')
  assert.equal(g.data.volume,.31)
  assert.equal(g.saveStatus,'saved')
  const degraded=createJourney({...io,write:(k,v)=>{if(k===backup)throw Error('full');io.write(k,v)}},story,routes)
  degraded.data.volume=.2;degraded.save()
  assert.equal(degraded.saveStatus,'primary-only')
  assert.equal(JSON.parse(store.get(saveKey)).volume,.2)
  assert.equal(store.get(backup),original[1][1])
  const failed=createJourney({...io,write:()=>{throw Error('read only')}},story,routes)
  failed.data.volume=.9;failed.save()
  assert.equal(failed.saveStatus,'failed')
  console.log('OK 15 invalid lamps, 43 out-of-bound steps and return tickets, storage outage and write failures')
 }
 {
  const loadGuide=record=>createJourney({read:()=>JSON.stringify({cleared:[],seen:[4],armorSeen:[4],...record}),write:()=>{}},story,routes)
  const old=loadGuide({})
  old.bestiary()
  assert.equal(old.menu.details,'击败 0  ·  重甲')
  const copy=loadGuide({defeats:[-1,null,'bad',2,12],ranksSeen:[0,null,[],[],['lord','lord','bad']]})
  copy.bestiary()
  assert.equal(copy.menu.details,'击败 12  ·  重甲  ·  领主')
  assert.deepEqual(copy.data.defeats.slice(0,5),[0,0,0,2,12])
  copy.menu.fieldGuide[0].action();assert(!copy.menu.details)
 }
 {
  for(const stage of ['C1-04','C3-03']){
   const lantern=routes[stage].checkpoints[0]
   const memory=new Map([[saveKey,JSON.stringify({stage,active:0,cleared:Object.keys(routes),lantern})]])
   const g=createJourney({read:k=>memory.get(k),write:(k,v)=>memory.set(k,v)},story,routes)
   g.start();g.save()
   assert.equal(g.level.cp,0)
   assert.equal(JSON.parse(memory.get(saveKey)).lantern,lantern)
  }
  const locked=createJourney({read:()=>null,write:()=>{}},story,routes)
  locked.map();locked.menu.buttons[2][1]()
  assert(!locked.menu.buttons.some(([t])=>t==='守卫练习'))
  const ids=['C1-03','C2-02','C2-04','C3-04']
  const begin={stage:'C1-04',active:0,cleared:Object.keys(routes),lantern:routes['C1-04'].checkpoints[0]}
  const slots=new Map([[saveKey,JSON.stringify(begin)]])
  const io={read:k=>slots.get(k),write:(k,v)=>slots.set(k,v)}
  const game=createJourney(io,story,routes)
  game.start()
  const suspended=game.level
  game.pause()
  const choose=n=>game.menu.buttons[n][1]()
  const tick=(dir,jump,pulse)=>{
   game.key('left',dir<0);game.key('right',dir>0);game.key('jump',!!jump);game.key('pulse',!!pulse);game.step()
  }
  for(const [row,id] of ids.entries())for(let tier=0;tier<=2;tier++){
   if(!tier){
    choose(3)
    if(row%2===0){
     game.menu.cards.find(a=>a.id===id).action();choose(3)
    }else{
     choose(2);for(let i=0;i<row;i++)choose(1)
     assert.equal(game.menu.buttons[2][0],'守卫练习');choose(2)
    }
   }
   choose(tier)
   const s=game.level,a=s.bird||s.stag
   assert.equal(s.c.stageID,id)
   assert.equal(a.tier,tier)
   if(tier===2)assert.equal(a.life,Math.floor(a.max*.48))
   for(let i=0;i<150;i++)tick(0)
   assert.equal(a.phase,'fight')
   if(tier===2)assert.equal(a.mode,'barrage')
   if(tier===1)assert(a.special&&a.life===a.max)
   game.pause()
   const elapsed=s.drill.frames
   for(let i=0;i<120;i++)game.step()
   assert.equal(s.drill.frames,elapsed)
   game.save()
   const copy=createJourney(io,story,routes)
   assert.equal(copy.data.stage,begin.stage);assert.equal(copy.data.lantern,begin.lantern)
   assert(!copy.data.duel)
   choose(1)
   const live=game.level
   assert.equal(live.drill.frames,0)
   if(row===3)fightStag(game,tick,()=>{})
   else fightBird(game,tick,()=>{})
   assert(live.trialWon,id+' practice '+tier+' '+(live.bird||live.stag).life+' falls '+live.falls)
   for(let i=0;i<84;i++)game.step()
   assert.equal(game.state,'modal')
   assert.equal(game.data.practiceBest[id+'-'+tier],live.drill.frames)
   assert.equal(game.menu.title,'新的最佳用时')
   choose(1)
   assert.equal(game.level,suspended)
   if(tier===2){
    game.menu.cancel()
    game.menu.cancel()
    assert(game.menu.cards)
    game.menu.cancel()
    assert.equal(game.state,'play')
    game.pause()
   }
  }
  choose(3);game.menu.cards.find(a=>a.id==='C1-03').action();choose(3);choose(2)
  game.level.assisted=true
  const record=game.data.practiceBest['C1-03-2']
  fightBird(game,tick,()=>{})
  for(let i=0;i<85;i++)game.step()
  assert.equal(game.menu.title,'辅助练习完成')
  assert.equal(game.data.practiceBest['C1-03-2'],record)
  const restored=createJourney(io,story,routes)
  assert.equal(Object.keys(restored.data.practiceBest).length,12)
  assert.deepEqual(restored.data.cleared,begin.cleared)
  assert(!restored.data.defeats.some(Boolean))
  assert.equal(restored.data.lantern,begin.lantern)
  console.log('OK 12 guardian practice runs, campaign isolation, pause, restart, records')
  if(process.argv.includes('--practice'))return
 }
 const checkGame=createJourney(host,story,routes)
 checkGame.credits()
 assert.equal(checkGame.menu.kind,'credits')
 assert(checkGame.menu.quote.includes('Chaos')&&checkGame.menu.source.includes('尼采'))
 checkGame.menu.buttons[0][1]()
 assert.equal(checkGame.state,'home')
 checkGame.bestiary()
 assert(checkGame.menu.fieldGuide.every(a=>a.name==='?'))
 checkGame.menu.cancel()
 checkGame.start()
 for(let i=0;i<60;i++)checkGame.step()
 checkGame.key('right',true)
 for(let i=0;i<20;i++)checkGame.step()
 checkGame.pause()
 assert.equal(checkGame.state,'modal')
 const x=checkGame.level.b.center.x
 for(let i=0;i<40;i++)checkGame.step()
 assert.equal(checkGame.level.b.center.x,x)
 checkGame.menu.cancel()
 assert.equal(checkGame.state,'play')
 assert.equal(!!checkGame.keys.right,false)
 checkGame.data.volume=.4
 checkGame.save()
 assert.equal(mem.get('lumentide1'),'old')
 assert.equal(mem.get('lumentide-phase1-preview1'),'preview')
 mem.set(saveKey+'-backup',mem.get(saveKey))
 mem.set(saveKey,'{bad json')
 assert.equal(createJourney(host,story,routes).data.volume,.4)
 assert.deepEqual(story,require('../assets/resources/data/story.json'))
 console.log('OK pause, resume, input reset, separate saves, backup recovery and narrative')
 // Queue a short hop just before landing. Only a pause should discard it.
 for(const scene of ['trail','area','passage'])for(const pause of [false,true]){
  const id='C1-01',c=routes[id]
  const lantern=c.checkpoints[c.steps.slice(0,c.explore.start).filter(a=>a[3]==='lamp').length]
  const slot={stage:id,cleared:scene==='passage'?[id]:[],active:0}
  if(scene==='area')Object.assign(slot,{lantern,visit:{id,at:0,keys:[]}})
  const game=createJourney({read:()=>JSON.stringify(slot),write:()=>{}},story,routes)
  if(scene==='passage'){
   game.map();game.menu.cards.find(a=>a.id===id).action()
   game.menu.buttons[1][1]();game.menu.buttons[0][1]()
  }else game.start()
  if(game.menu?.kind==='story')game.menu.cancel()
  const s=game.level,b=s.b
  assert.equal(s.area?'area':s.passage?'passage':'trail',scene)
  for(let n=0;n<15;n++)game.step()
  const y=b.bottom
  const tap=()=>{game.key('jump',true);game.step();game.key('jump',false)}
  tap()
  for(let n=0;n<40&&!(b.bottom>y-23&&b.velocity.y>0);n++)game.step()
  assert(b.velocity.y>0&&b.bottom<y,scene+' descending')
  tap()
  assert((s.area||s.passage||s).buffer>0,scene+' queued')
  if(pause){game.pause();game.menu.cancel()}
  for(let n=0;n<5;n++)game.step()
  if(pause){
   assert(b.blocked.down&&b.velocity.y===0,scene+' no phantom jump')
   tap();assert(b.velocity.y<0,scene+' new input works')
  }else assert(b.velocity.y<0,scene+' normal buffer preserved')
 }
 console.log('OK buffered jumps: main path, fork and crossing with and without pausing')
 // A switch or lift owns its press until release, including a long hold.
 {
  const controls=[['C1-04',7,'switch']]
  for(const id of ['C1-02','C1-04','C2-01','C2-02','C2-03','C2-04','C3-01','C3-03','M3','M2']){
   controls.push([id,routes[id].explore.lift[0],'lift'])
  }
  for(const [id,at,kind] of controls)for(const frames of [1,24]){
   const c=routes[id],p=c.explore
   const lantern=c.checkpoints[c.steps.slice(0,p.start).filter(a=>a[3]==='lamp').length]
   const slot=JSON.stringify({stage:id,lantern,cleared:Object.keys(routes),active:0,visit:{id,at,keys:[]}})
   const game=createJourney({read:()=>slot,write:()=>{}},story,routes)
   game.start()
   if(game.menu?.kind==='story')game.menu.cancel()
   const a=game.level.area
   for(let n=0;n<3;n++)game.step()
   const tap=n=>{
    game.key('pulse',true)
    for(let i=0;i<n;i++)game.step()
    game.key('pulse',false);game.step()
   }
   tap(frames)
   assert(kind==='lift'?a.ctx.record.open:a.ctx.record.broken,id+' device')
   assert(!a.swing&&!a.charge&&!a.recovery,id+' consumed interaction')
   if(kind==='switch'){
    tap(1)
    assert.equal(a.swing,1,'freed switch permits attack')
   }else if(!p.rope){
    tap(1)
    assert(a.riding&&!a.swing&&!a.charge,id+' ride')
   }
  }
  console.log('OK switch and 10 lift controls: tap, hold, release and reuse')
 }
 // Cancelled input is not a release, even if it never reached a simulation tick.
 assert.equal(bladeStatus({rest:.74,bladeDelay:1.48,recovery:0}).progress,.5)
 for(const [id,c] of Object.entries(routes)){
  const lamp=c.checkpoints[c.steps.slice(0,c.explore.start).filter(a=>a[3]==='lamp').length]
  const slot=JSON.stringify({stage:id,lantern:lamp,cleared:Object.keys(routes),active:0,visit:{id,at:0,keys:[]}})
  const game=createJourney({read:()=>slot,write:()=>{}},story,routes)
  game.start()
  if(game.menu?.kind==='story')game.menu.cancel()
  const s=game.level,a=s.area
  const hold=n=>{game.key('pulse',true);for(let i=0;i<n;i++)game.step()}
  for(const mode of ['early','touch','pause']){
   hold(mode==='early'?0:21)
   if(mode!=='early')assert(bladeStatus(s).chargeReady,id)
   if(mode==='pause'){game.pause();game.menu.cancel()}
   else game.cancelAttack()
   game.step()
   assert(!bladeStatus(s).casting&&!a.swing&&!a.recovery&&a.slash<=0,id+' cancelled '+mode)
  }
  // Keep a nearby attack in C2-03 from interrupting the deliberate release.
  a.lock=4
  hold(21)
  game.key('pulse',false);game.step()
  assert(a.heavy&&a.swing===1&&a.slash>0,id+' intentional release')
  assert.equal(bladeStatus(s).rest,a.recovery)
  assert.equal(bladeStatus(s).progress,0)
  const before=a.recovery
  game.pause();game.menu.cancel()
  assert.equal(bladeStatus(s).rest,before)
  game.step()
  assert(bladeStatus(s).progress>0&&bladeStatus(s).progress<1)
  for(let i=0;i<92;i++)game.step()
  assert.equal(bladeStatus(s).progress,1)
  hold(2);game.key('pulse',false);game.step()
  assert(!a.heavy&&a.swing===2&&bladeStatus(s).rest===.46,id+' quick cut')
 }
 console.log('OK 15 forks: cancelled before tick, touch cancel, pause, release, cooldown, quick cut')
 for(const [id,pathsHere] of Object.entries(paths)){
  const c=routes[id],p=c.explore
  if(id==='C1-03')pathsHere.push([1,16,17,18,19,10,11,12,13,15])
  for(const [k,path] of pathsHere.entries()){
   const lamp=c.checkpoints[c.steps.slice(0,p.start).filter(a=>a[3]==='lamp').length]
   mem.set(saveKey,JSON.stringify({stage:id,lantern:lamp,cleared:Object.keys(routes),active:0,feather:true,visit:{id,at:0,keys:[]}}))
   const game=createJourney(host,story,routes)
   game.start()
   const s=game.level,b=s.b
   const tick=(x=0,j=false,f=false)=>{
    if(game.menu?.kind==='story')game.menu.cancel()
    game.key('right',x>0);game.key('left',x<0);game.key('jump',j);game.key('pulse',f);game.step()
   }
   const {go,exit}=roomControls(game,tick)
   for(let n=0;n<40;n++)tick()
   for(const i of path)go(i)
   const pulse=()=>{tick();tick(0,false,true);for(let n=0;n<62;n++)tick()}
   if(k===0&&!p.seals&&!p.rope){
    if(!p.floors)pulse()
    for(let floor=p.floors?.length-1||1;floor>0;floor--){if(p.floors)for(let n=0;n<6;n++)tick(-1);pulse()}
    assert.equal(s.area.run.at,0,id+' lift up')
    assert.equal(createJourney(host,story,routes).data.visit.at,0)
    if(p.floors){
     for(let j=1;j<p.floors.length;j++){
      for(let n=0;n<6;n++)tick(1)
      pulse()
     }
    }else pulse()
    assert.equal(s.area.run.at,path.at(-1),id+' lift down')
   }
   exit()
   assert.equal(s.cp,p.end)
   console.log('OK fork',id,k)
  }
 }
 // Revisit the lower C1-03 route, activate the lift, then leave by the door.
 // Previously walking beyond the lift called toHome() and dropped the level.
 {
  const id='C1-03',stage='C2-01',lantern=routes[stage].checkpoints[1]
  mem.set(saveKey,JSON.stringify({stage,lantern,active:0,cleared:Object.keys(routes)}))
  const game=createJourney(host,story,routes)
  game.map();game.menu.cards.find(a=>a.id===id).action();game.menu.buttons[0][1]()
  const tick=(dir=0,j=false,f=false)=>{
   if(game.menu?.kind==='story')game.menu.cancel()
   game.key('right',dir>0);game.key('left',dir<0);game.key('jump',j);game.key('pulse',f);game.step()
  }
  for(let n=0;n<40;n++)tick()
  const {go,exit}=roomControls(game,tick)
  for(const i of paths[id][1])go(i)
  tick();tick(0,false,true);tick()
  assert(game.data.explored[id].open)
  exit()
  assert.equal(game.state,'play')
  assert.equal(game.level.c.stageID,stage)
  assert.equal(game.data.lantern,lantern)
  assert.equal(createJourney(host,story,routes).data.lantern,lantern)
  assert(!game.data.returnSave)
  console.log('OK C1-03 lower shortcut restores the original trail')
 }
 // Every mirror has a safe destination, a way back and a stable saved pose.
 for(const [from,to] of [[1,11],[2,8],[3,10],[4,6]]){
  const id='C2-03',c=routes[id],old=['guard-18','swing-22']
  mem.set(saveKey,JSON.stringify({stage:id,lantern:c.checkpoints[2],cleared:Object.keys(routes),active:0,
   melodies:{[id]:old},visit:{id,at:from,keys:[]}}))
  const game=createJourney(host,story,routes)
  game.start()
  const a=game.level.area
  assert(!game.level.melody&&!a.tiles[10].enabled&&!a.tiles[11].enabled)
  const step=(pulse=false)=>{
   if(game.menu?.kind==='story')game.menu.cancel()
   game.key('pulse',pulse);game.step()
  }
  for(let i=0;i<8;i++)step()
  for(const target of [to,from]){
   step(true)
   for(let i=0;i<58;i++)step()
   assert.equal(a.run.at,target)
   assert(a.tiles[10].enabled&&a.tiles[11].enabled)
   const copy=createJourney(host,story,routes)
   copy.start()
   assert.equal(copy.level.area.run.at,target)
   assert.deepEqual(copy.data.melodies[id],old)
  }
 }
 console.log('OK four mirror pairs, ice bridges and legacy note saves')
 // Exercise each new fork with stick movement and the regular interaction key.
 function enterFork(id,at){
  const c=routes[id],p=c.explore
  const lantern=c.checkpoints[c.steps.slice(0,p.start).filter(a=>a[3]==='lamp').length]
  mem.clear()
  mem.set(saveKey,JSON.stringify({stage:id,lantern,cleared:Object.keys(routes),active:0,visit:{id,at,keys:[]}}))
  const game=createJourney({...host,touch:true},story,routes)
  game.start()
  const s=game.level
  const tick=(n,dir=0,pulse=false)=>{
   for(let i=0;i<n;i++){
    if(game.menu?.kind==='story')game.menu.cancel()
    game.joystick(dir,0);game.key('pulse',pulse);game.step()
   }
  }
  tick(4)
  return {game,s,a:s.area,tick}
 }
 for(const [id,dock] of [['C2-01',5],['M3',6]]){
  for(const dir of [-1,1]){
   const {a,tick,s}=enterFork(id,dock)
   tick(1,0,true);tick(20,dir)
   assert(a.riding?.boat)
   const reload=createJourney(host,story,routes)
   reload.start()
   assert.equal(reload.level.area.run.at,dock)
   s.revive(true)
   assert(!a.riding&&s.b.center.x===a.tiles[dock].cx)
   tick(2);tick(1,0,true);tick(57,dir);tick(60)
   assert(!a.riding)
   assert.equal(a.run.at,dock+(dir<0?2:3))
  }
 }
 for(const at of [1,9]){
  const {game,a,s,tick}=enterFork('C2-02',at)
  const h=a.tiles[at].y
  tick(1,0,true);tick(110)
  assert.equal(s.b.support?.i,at)
  assert.equal(s.b.bottom,h-334)
  const reload=createJourney(host,story,routes)
  reload.start()
  assert.equal(reload.level.area.run.at,at)
  assert.equal(reload.level.b.bottom,h)
  tick(1,0,true);tick(110)
  assert.equal(s.b.bottom,h)
  tick(1,0,true);tick(110);tick(1,0,true);tick(10)
  game.key('jump',true);tick(3)
  assert(!s.b.support&&s.b.velocity.y<0)
  game.key('jump',false)
 }
 {
  mem.set(saveKey,JSON.stringify({stage:'C3-03',lantern:'trail-C3-03-6',cleared:Object.keys(routes),active:0}))
  const game=createJourney(host,story,routes)
  game.start()
  while(game.menu?.kind==='story')game.menu.cancel()
  const s=game.level
  for(const [i,q] of s.cover.entries()){
   s.b.reset(q.x-60,q.y-24)
   const guard=s.pack.find(m=>m.i===[12,17][i])
   guard.bolts=[35,300].map(h=>({x:q.x+3,y:q.y-h,vx:-180,vy:0,life:1}))
   game.step()
   assert.deepEqual(guard.bolts.map(p=>p.y),[q.y-300])
  }
 }
 {
  const {a,tick}=enterFork('C2-04',1)
  tick(1,0,true);tick(22)
  assert(a.ripple)
  tick(12)
  const guard=a.enemies.find(m=>m.i===2)
  assert(guard.phase==='hurt'&&guard.timer>2)
 }
 {
  const {a,tick}=enterFork('C1-04',2)
  tick(1,0,true);tick(2)
  assert(a.ctx.record.broken)
  assert(createJourney(host,story,routes).data.explored['C1-04'].broken)
 }
 for(const id of ['M1','M2','M3']){
  const {s,a,tick}=enterFork(id,1)
  assert(!a.enemies.length&&!s.pack.length&&!s.loops.length)
  s.b.reset(5,a.height+50);tick(2)
  assert(s.b.support===a.tiles[1]&&!s.dying&&!s.falls)
 }
 console.log('OK boat steering and return, tidal ride, silk stun, roof switch, memory rewinds')
 for(const [id,c] of Object.entries(routes)){
  const plan=c.explore
  if(!plan.cell)continue
  const orig={C:'C1-03',lamp:routes['C1-03'].checkpoints[1]}
  mem.set(saveKey,JSON.stringify({stage:orig.C,lantern:orig.lamp,cleared:Object.keys(routes),active:0,feather:true}))
  let game=createJourney(host,story,routes)
  game.map()
  game.menu.cards.find(a=>a.id===id).action()
  game.menu.buttons[0][1]()
  const tick=(x=0,j=false,f=false)=>{
   game.key('right',x>0);game.key('left',x<0);game.key('jump',j);game.key('pulse',f);game.step()
  }
  for(let i=0;i<22;i++)tick()
  const path=paths[id].find(a=>a.includes(plan.cache))
  path.slice(0,path.indexOf(plan.cache)+1).forEach(roomControls(game,tick).go)
  game.pause();game.menu.buttons[2][1]()
  assert.equal(game.menu.chart.at,plan.cache)
  game.menu.buttons[0][1]()
  tick();tick(0,false,true)
  assert(game.level.area.plan.cellRoom,id)
  game=createJourney(host,story,routes);game.start()
  assert(game.level.area.plan.cellRoom)
  for(let i=0;i<24;i++)tick()
  const controls=roomControls(game,tick)
  for(const i of [1,2,3])controls.go(i)
  for(let n=0;n<50&&!game.level.area.doorReady;n++)tick(1)
  assert(game.level.area.plan.cellRoom&&game.level.area.doorReady)
  enterDoor(game,tick)
  assert.equal(game.level.area.run.at,plan.cache)
  assert(game.data.explored[id].inner.found)
  game.toHome()
  const after=createJourney(host,story,routes)
  assert.equal(after.data.stage,orig.C)
  assert.equal(after.data.lantern,orig.lamp)
  assert(!after.data.returnSave)
  console.log('OK map, revisit and secret',id)
 }
 if(process.argv.includes('--areas'))return
 const {travelBadges,travelGifts}=await import(moduleURL(stripTypeScriptTypes(read('Stage.ts'))))
 const zh=key=>key
 const hudState={c:{tier:2},extra:true,jumpCD:0,rings:[{}],canDash:true,cool:0,hasWing:true,boosted:3.1,slick:.1,flying:0}
 assert.deepEqual(travelBadges(hudState,{feather:true},zh).map(x=>x.kind),['blade','feather','hook','dash','glide'])
 assert.deepEqual(travelGifts(hudState,zh,false),['风铃 4s','流璃 1s','星翎 [Q]'])
 Object.assign(hudState,{hasWing:false,boosted:0,slick:0,flying:3.9})
 assert.deepEqual(travelGifts(hudState,zh,true),['飞行 4s'])
 const heroFrames=new Set(),poses=new Set(),turns=new Set()
 const baseline=[[1228,1300,3294,885,1145,0,2157,1145,1117,3014,0,1313,2318,2111,716,797,678],
                 [1275,1344,3339,885,1191,0,2182,1145,1117,3014,0,1304,2318,2111]]
 {
  const {readProgress}=await import(moduleURL(compile('Progress')))
  const id='C1-01',c=routes[id]
  const before=[2,7,12,18,25,32,39,41,48,55,61],after=[2,7,7,10,10,10,10,10,15,15,18]
  const load=v=>readProgress({read:key=>key===saveKey?JSON.stringify(v):null},routes)
  for(const [i,checkpoint] of before.entries()){
   const lantern=['hollow','canopy'][i]||'trail-C1-01-'+(i+1)
   const old={stage:id,zone:0,checkpoint,lantern,active:0}
   const save=load({...old,cleared:[],returnSave:old})
   assert.equal(save.checkpoint,after[i])
   assert.equal(save.returnSave.checkpoint,after[i])
   assert.equal(load(save).checkpoint,after[i],'migration must be stable')
   if(checkpoint===18||checkpoint===48){
    const trip={...old,cleared:[],pendingPass:lantern,passStep:2}
    const mid=createJourney({read:k=>k===saveKey?JSON.stringify(trip):null,write(){}},story,routes)
    mid.start()
    assert.equal(mid.level.passage.index,2)
   }
  }
  const oldVisit=load({stage:id,lantern:'trail-C1-01-4',checkpoint:18,cleared:[],visit:{id,at:3,keys:[3]}})
  assert.equal(oldVisit.checkpoint,c.explore.start)
  assert.deepEqual(oldVisit.visit.keys,[3])
  // Shortening a route is allowed. Removing its mechanic is not.
  const sample=audit(id,c)
  sample.frame({c:{stageID:id},area:true},true)
  for(const turn of c.course.turns.slice(1))sample.frame({c:{stageID:id},passage:{turn}},true)
  assert.throws(()=>sample.finish(),/missing hollow interaction/)
  for(const i of [c.grove.vine,c.grove.spring]){
   sample.frame({c:{stageID:id},b:{support:{i}}},true)
  }
  assert.equal(sample.finish().frames,2,'short routes with the interactions remain valid')
  console.log('OK hollow legacy lamps, return tickets, exploration, crossings and missing interaction control')
 }
 let restoredLights=0
 for(const [id,route] of Object.entries(routes)){
  const indices=route.steps.map((a,i)=>a[3]==='lamp'?i:-1).filter(i=>i>=0)
  route.checkpoints.forEach((lantern,k)=>{
   mem.set(saveKey,JSON.stringify({stage:id,lantern,cleared:Object.keys(routes),active:0,checkpoint:999}))
   const restored=createJourney(host,story,routes)
   assert.equal(restored.data.stage,id)
   assert.equal(restored.data.checkpoint,indices[k],id+' '+lantern)
   restoredLights++
  })
 }
 console.log('OK named lanterns',restoredLights)
 let count=0,landings=0
 for(const [id,c] of Object.entries(routes)){
  const {start,turns}=c.course
  assert.ok(turns.length>=2&&Math.abs(start)===1)
  for(const [i,t] of turns.entries()){
   count++;landings+=t.path.length-1
   const lantern=c.checkpoints[c.steps.slice(0,t.lamp).filter(a=>a[3]==='lamp').length]
   assert.equal(c.steps[t.lamp][3],'lamp')
   const snapshot={stage:id,lantern,cleared:Object.keys(routes),active:0}
   mem.set(saveKey,JSON.stringify({...snapshot,pendingPass:lantern,passStep:2}))
   const mid=createJourney(host,story,routes)
   mid.start()
   const s=mid.level
   assert.equal(s.passage.index,2)
   assert.equal(s.b.bottom,t.path[2][1])
   s.b.reset(45,2000);s.revive(true)
   assert.equal(s.passage.index,2)
   assert.equal(s.b.bottom,t.path[2][1])
   if(id==='C1-01'&&t.kind==='rise'){
    while(mid.menu?.kind==='story')mid.menu.cancel()
    mid.key('right',true)
    for(let n=0;n<60;n++)mid.step()
    assert.equal(s.passage.index,2)
    assert.equal(s.b.bottom,t.path[2][1])
    mid.pause()
    mid.menu.buttons[1][1]()
    assert.equal(s.b.center.x,t.path[2][0])
   }
   mem.set(saveKey,JSON.stringify(snapshot))
   const after=createJourney(host,story,routes)
   after.start()
   assert(!after.level.passage)
   assert.equal(after.level.axis,start*(-1)**turns.slice(0,i+1).filter(u=>!u.practiceOnly).length)
   assert(after.level.sectionRight-after.level.sectionLeft>=1280)
  }
 }
 for(const [id,c] of Object.entries(routes))for(const [j,t] of c.course.turns.entries()){
  const stage='C2-01',lantern=routes[stage].checkpoints[1]
  mem.set(saveKey,JSON.stringify({stage,lantern,active:0,cleared:Object.keys(routes)}))
  const game=createJourney(host,story,routes)
  game.map();game.menu.cards.find(a=>a.id===id).action()
  game.menu.buttons[1][1]();game.menu.buttons[j][1]()
  const s=game.level,p=s.passage,b=s.b
  assert(p&&p.turn===t,id+' select crossing '+j)
  const tick=(dir=0,jump=false,pulse=false)=>{
   if(game.menu?.kind==='story')game.menu.cancel()
   game.key('left',dir<0);game.key('right',dir>0)
   game.key('jump',jump);game.key('pulse',pulse);game.step()
  }
  for(let n=0;n<25;n++)tick()
  for(let k=1;k<p.tiles.length;k++){
   const a=p.tiles[k-1],d=p.tiles[k],dir=Math.sign(d.x-a.x)
   const edge=a.x+(dir>0?a.w-25:25)
   for(let i=0;i<80&&dir*(edge-b.center.x)>0;i++)tick(dir)
   if(p.crossing){
    game.key('hook',true)
    for(let i=0;i<51;i++){
     tick()
     if(i===11||i===43){
      assert(p.tethered)
      const before=[b.center.x,b.center.y,p.lineReady,p.index]
      game.pause();game.menu.cancel()
      for(let f=0;f<65;f++)tick()
      assert(s.awaitHook&&p.tethered,id+' paused thread')
      assert.deepEqual([b.center.x,b.center.y,p.lineReady,p.index],before)
      game.key('hook',true)
     }
    }
    assert(!s.awaitHook&&!p.tethered,id+' preserves time limit')
    game.key('hook',false)
   }
   for(let i=0;i<110&&p.index<k;i++)tick(dir*(d.x+d.w/2-b.center.x)>25?dir:0,i<15&&d.y<a.y)
   assert.equal(p.index,k,id+' '+t.mode+' step '+k)
  }
  for(let n=0;n<55&&!p.doorReady;n++)tick(Math.sign(p.target.x+p.target.w/2-b.center.x))
  assert(p.doorReady,id+' crossing door')
  tick(0,false,true)
  for(let i=0;i<32;i++)tick()
  assert(!game.data.returnSave&&game.data.stage===stage&&game.data.lantern===lantern,id+' return')
 }
 console.log('OK 43 optional crossings via map, restore original lamp')
 console.log('OK switchback saves',count,'landings',landings)
 // Independent input checks starting from named saves, outside the timed routes.
 for(const [id,lantern] of [['C1-02','trail-C1-02-12'],['C1-03','nest']]){
  mem.set(saveKey,JSON.stringify({stage:id,lantern,cleared:Object.keys(routes),active:0}))
  const game=createJourney(host,story,routes)
  game.start()
  const s=game.level,b=s.b
  function tick(right=false,jump=false,pulse=false){
   if(game.menu?.kind==='story')game.menu.cancel()
   game.key('right',right&&s.axis===1);game.key('left',right&&s.axis===-1);game.key('jump',jump);game.key('pulse',pulse);game.step()
  }
  for(let i=0;i<55;i++)tick()
  const walk=x=>{for(let n=0;n<120&&b.center.x<x;n++)tick(true)}
  if(id==='C1-02'){
   const q=s.melody
   for(let i=0;i<96;i++)tick(true,i===9||i===31)
   assert(!q.open&&!s.leaving&&b.center.x<=q.x-28&&b.center.x>q.x-38)
   tick(false,false,true);tick()
   assert.equal(s.hunt.kind,'swing')
   assert.equal(s.cp,2)
   const src=s.c.path[2],ring=s.rings.find(r=>r.i===3)
   walk(src.x+src.w-24)
   for(let n=0;n<90;n++){
    tick(true,n<13)
    if(n>5&&b.blocked.down)break
   }
   walk(ring.x-290)
   game.key('hook',true)
   for(let n=0;n<120&&s.hunt;n++)tick(true)
   game.key('hook',false)
   assert(!s.hunt&&q.notes[0].lit&&!q.open)
   assert.equal(s.cp,q.gate.i)
   const copy=createJourney(host,story,routes)
   copy.start()
   assert(copy.level.melody.notes[0].lit&&!copy.level.melody.open)
   assert.equal(copy.level.cp,q.gate.i)
  }else{
   const edge=i=>s.c.path[i].x+s.c.path[i].w
   walk(edge(6)-24)
   for(let n=0;n<90;n++){
    tick(true,n<13)
    if(n>5&&b.blocked.down)break
   }
   assert.equal(b.support,s.c.path[7])
   walk(edge(7)-5)
   for(let n=0;n<150&&!s.dying;n++){
    tick(true,n<13||n>=22&&n<35)
    assert(b.center.x<s.c.path[8].x)
   }
   assert(s.dying&&!s.rings[0].lit)
  }
 }
 console.log('OK locked note wall and return path and blocked untethered double jump')
 for(const id of ['C1-03','C2-02','C2-04','C3-04']){
  mem.set(saveKey,JSON.stringify({stage:id,cleared:Object.keys(routes),active:0,duel:true}))
  const game=createJourney(host,story,routes)
  game.start()
  const s=game.level,b=s.b,a=s.bird||s.stag
  for(let frame=0;frame<310;frame++){
   if(game.menu?.kind==='story')game.menu.cancel()
   game.key('right',true)
   game.key('jump',!s.stag&&frame>=24&&frame<37)
   game.step()
  }
  assert(a.right-a.left>1280&&b.center.x>1400&&s.cam.scrollX>570&&!s.dying,id+' wing')
  game.key('right',false)
  game.pause()
  game.menu.buttons[1][1]()
  assert(s.dying>0)
  for(let n=0;n<45;n++)game.step()
  assert.equal(a.life,a.max)
  assert(b.center.x<175&&!s.dying&&a.tier===0&&!a.shots.length)
 }
 console.log('OK four arena wings and camera travel')
 const art=new Set(artFiles.keys())
 for(const gather of [false,true]){
  mem.clear()
  const game=createJourney(host,story,routes),{data}=game
  game.start()
  let frames=0,keeperFrames=0,skyAir=0,skyTotal=0
  const shock=new Set(),departed=new Set(),acts=new Set(),roars=new Set()
  host.roar=row=>roars.add(row)
  const summaries=[]
  let journeyAudit
  const responses=new Set(),moves=new Set()
  const refilled=new Set(),enraged=new Set(),persisted=new Set(),volleys=new Set()
  const act=(k,on)=>game.key(k,!!on)
  function step(n=1){while(n-->0){
   frames++;game.step()
   journeyAudit?.frame(game.level,game.state==='play')
   const lv=game.level,boss=lv?.bird||lv?.stag
   if(lv?.stag?.life&&game.state==='play')keeperFrames++
   if(lv?.c.stageID==='C3-01'&&game.state==='play'&&!lv.openingDoor&&!lv.leaving){
    skyTotal++
    if(!lv.b.support)skyAir++
   }
   if(boss?.departure)departed.add(boss.row)
   if(boss?.life){
    if(lv.stag&&boss.phase==='shift'){
     const safe=lv.c.ledges.find(l=>l.kind==='arena'&&l.x===217)
     assert(safe?.enabled&&safe.y===547&&safe.w===232,'lost stable moon span')
    }
    if(boss.phase==='intro'||boss.phase==='shift'){
     const life=boss.life
     lv.arena.strike(()=>assert.fail('protected boss was hit'),()=>true)
     assert.equal(boss.life,life)
     if(lv.cam.waveTime>0)shock.add(boss.row)
    }
    const {row,tier,phase,mode}=boss
    if(boss.special){
     assert.equal(tier,1);moves.add(mode)
     if(boss.reward)responses.add(row)
    }
    if(phase==='fight'&&tier===1&&boss.life===boss.max)refilled.add(row)
    if(phase==='shift'&&tier===2){
     assert(boss.life<=boss.max*.48&&boss.life>0)
     enraged.add(row)
    }
    if(phase==='fight'&&mode!=='summon'&&lv.pack.some(m=>m.summoned&&!m.gone&&m.img.visible))persisted.add(row)
    if(mode==='barrage'&&boss.boltsSent===5)volleys.add(row)
   }
   if(game.level?.hero?.texture==='blade')heroFrames.add(game.level.hero.pose)
   if(game.level)for(const m of game.level.shifts||[]){
    if(m.l.kind!=='flip'||!m.hit)continue
    const angle=m.l.land.hinge
    assert.ok(angle>=0&&angle<=360)
    if(angle>1&&angle<89&&m.l.enabled)turns.add('tilt')
    if(angle>=90&&!m.l.enabled)turns.add('fold')
    if(angle>180&&angle<360&&!m.l.enabled)turns.add('return')
   }
   if(game.level)for(const a of game.level.actors){
    if(a.texture==='guardians'&&a.visible&&!a.dead){
      assert.ok(Number.isInteger(a.pose)&&a.pose>=0&&a.pose<16)
      poses.add(a.pose)
      if(a.actionFrame>=0){assert.equal(Math.floor(a.actionFrame/16),Math.floor(a.pose/4));acts.add(a.actionFrame)}
    }
    if(a.kind==='image'&&a.visible&&!a.dead&&!art.has(a.texture))throw Error('Missing texture '+a.texture)
   }
   if(game.menu?.kind==='story')game.menu.cancel()
  }}
  function play(z,opt){
   if(!opt.first)game.menu.buttons[opt.side?1:0][1]()
   step(55)
   let s=game.level,b=s.b,c=s.c,P=c.path,at=0,stage='start'
   const dx=()=>b.center.x
   const check=(ok,msg)=>{if(!ok)throw Error(msg)}
   const tick=(dir=0,j=false,f=false)=>{
    if(!s.passage&&!s.area)dir*=s.axis
    act('right',dir>0);act('left',dir<0);act('jump',j);act('pulse',f)
    step();check(!s.dying,'death')
   }
   function walk(to){
    const sign=Math.sign(to-dx())
    for(let i=0;i<300&&sign*(to-dx())>0&&!s.leaving;i++){
     const knight=s.pack.find(m=>!m.gone&&m.knight&&Math.abs(m.py-b.center.y)<60&&sign*(m.px-dx())>0&&sign*(m.px-dx())<143)
     if(knight&&b.blocked.down){
      for(let j=0;j<54;j++){
       tick(sign*(to-dx())>30?sign:0,j<10)
       if(j>5&&b.blocked.down)break
      }
     }else tick(sign)
    }
    check(s.leaving||sign*(to-dx())<=7,'blocked at '+Math.round(dx())+' to '+to)
   }
   function leap(src,d,pt,dbl=false){
    let sign=Math.sign(pt-dx())
    for(let n=0;n<115&&!s.leaving;n++){
     tick(sign*(pt-dx())>30?sign:0,n<(dbl?18:13)||dbl&&data.feather&&n>=22&&n<35)
     if(n>5&&b.blocked.down)break
    }
    check(s.leaving||Math.abs(b.bottom-d.y)<5,'target '+pt+' at y '+d.y)
   }
   function cross(src,d,pt){
    const sign=Math.sign(d.x-src.x)
    walk(src.x+(sign>0?src.w-23:23)-sign*(opt.early||0))
    pt??=d.x+(sign>0?72:d.w-72)
    if(src.y-d.y>131&&s.jumpCD>0)step(Math.ceil(60*s.jumpCD)+1)
    leap(src,d,pt,src.y-d.y>131||Math.abs(pt-dx())>262-(src.y-d.y)*.46)
   }
   function swingTo(d,i){
    const series=s.rings.filter(r=>r.i===i)
    for(const r of series){
     stage='swing '+r.x
     if(dx()<r.x-295)walk(r.x-295)
     act('hook',true)
     for(let k=0;k<28&&!s.attached;k++)tick(1)
     check(s.attached===r,'failed catch')
     const left=s.holdLeft,angle=s.angle
     game.pause();game.menu.cancel()
     for(let f=0;f<10;f++)game.step()
     check(s.awaitHook&&s.attached===r&&s.holdLeft===left&&s.angle===angle,'paused swing')
     game.key('hook',true)
     for(let n=0;n<90&&s.angle<(opt.angle||.55);n++)tick(1)
     check(r.lit,'ring locked')
     act('hook',false);tick(1)
    }
    stage='landing'
    for(let n=0;n<136;n++){
     tick(dx()<d.x+56?1:0,n>=13&&n<=25&&(n===13?b.bottom>d.y+12:game.keys.jump))
     if(b.blocked.down)break
    }
    check(Math.abs(b.bottom-d.y)<4,'missed landing '+d.x)
   }
   function light(w){
    stage='wick '+w.i
    walk(w.x-61)
    tick();tick(0,false,true);tick()
    check(w.lit,'unlit')
    for(let n=0;n<650&&!w.clear;n++){
     const o=w.guards.find(o=>!o.gone)
     const dist=o?o.img.x-dx():0
     const attackable=o&&Math.abs(dist)>64&&Math.abs(dist)<180
     const turn=o&&Math.sign(dist)!==s.face?Math.sign(dist):0
     tick(o&&Math.abs(dist)>198?Math.sign(dist):turn,false,s.rest<=0&&!!o&&(s.casting?!s.chargeReady||!attackable:!game.keys.pulse))
    }
    tick()
    check(w.clear,'guards alive')
   }
   try{
    check(s.z===z,'route mismatch')
    const portals=s.actors.filter(a=>a.texture==='portal')
    check(portals.length===1&&portals[0].displayHeight===229&&portals[0].displayWidth===237,'large exit only')
    const route=z===1&&opt.low?[...P.slice(0,5),...c.ledges.slice(-2),...P.slice(8)]:P
    for(let j=1;j<route.length&&!s.trial&&!s.stag;j++){
     let a=route[j-1],d=route[j]
     at=j;stage='cross'
     if(s.nextArea&&s.nextArea.start===a.i){
      stage='explore'
      for(let n=0;n<100&&!s.doorReady;n++)tick(Math.sign(a.x+a.w/2-dx()))
      check(!s.area&&s.doorReady,'waiting at area door')
      enterDoor(game,tick)
      check(s.area,'no fork')
      const {go,exit}=roomControls(game,tick)
      for(const i of paths[c.stageID][+gather])go(i)
      exit()
      while(j<route.length&&route[j-1].i!==s.cp)j++
      a=route[j-1];d=route[j]
     }else if(s.nextTurn?.lamp===a.i){
      stage='switchback'
      const heading=s.axis
      for(let n=0;n<100&&!s.doorReady;n++)tick(Math.sign(a.x+a.w/2-dx()))
      check(!s.passage&&s.doorReady,'waiting at passage door')
      enterDoor(game,tick)
      const p=s.passage
      check(p,'no passage')
      const startY=p.cam.scrollY
      let travel=0
      for(let k=1;k<p.tiles.length;k++){
       const from=p.tiles[k-1],to=p.tiles[k],sign=Math.sign(to.x-from.x)
       const takeoff=from.x+(sign>0?from.w-25:25)
       for(let n=0;n<80&&sign*(takeoff-dx())>0;n++)tick(sign)
       if(p.crossing){
        game.key('hook',true)
        for(let n=0;n<51&&p.index<k;n++)tick()
        game.key('hook',false)
       }
       const goal=to.x+to.w/2
       for(let n=0;n<110&&s.passage&&p.index<k;n++){
        tick(sign*(goal-dx())>25?sign:0,n<15&&to.y<from.y)
        travel=Math.max(travel,Math.abs(startY-p.cam.scrollY))
       }
       check(p.index===k,'missed '+p.turn.kind+' '+k+' of '+p.tiles.length)
      }
      for(let n=0;n<50&&!p.doorReady;n++)tick(Math.sign(p.target.x+p.target.w/2-dx()))
      check(s.passage===p&&p.doorReady,'passage waiting at door')
      enterDoor(game,tick)
      check(travel>360&&!s.passage&&s.axis===-heading&&data.pendingPass===null,'switchback exit')
      tick()
     }
     const circuit=s.loops.find(q=>q.stamps[1]===a)
     if(circuit){
      stage='drop'
      for(let k=0;k<110&&!circuit.open;k++)tick(dx()<circuit.hub.x+330?1:0)
      check(circuit.open,'failed loop '+circuit.next)
      a=circuit.hub
     }
     const note=s.melody?.notes.find(k=>k.i===a.i&&!k.lit)
     if(note?.kind==='perch'){tick(0,false,true);tick();check(note.lit,'silent perch')}
     if(note?.kind==='guard'){
      const enemy=s.pack.find(k=>k.i===a.i)
      for(let n=0;n<245&&!enemy.gone;n++){
       const delta=enemy.px-dx()
       const run=Math.abs(delta)>149?Math.sign(delta):Math.sign(delta)!==s.face?Math.sign(delta):0
       tick(run,false,!s.rest&&(s.casting?!s.chargeReady||Math.abs(delta)>178:!game.keys.pulse))
      }
      check(enemy.gone&&note.lit,'guard survived '+Math.round(enemy.px))
     }
     const drill=s.rituals.find(r=>r.l===a&&['lesson','parry'].includes(a.kind))
     if(drill){
      walk(a.x+160)
      for(let n=0;n<800&&!drill.done;n++){
       const p=drill.bolt
       tick(0,p&&!p.gold&&p.x-dx()<123,p?.gold&&!p.back&&p.x-dx()<155)
      }
      check(drill.done,'unfinished parry')
     }
     if(opt.gather&&s.firefly&&Math.abs(s.firefly.x-(a.x+a.w/2))<1){
      const tx=s.firefly.x
      if(dx()<tx-34)walk(tx-34)
      for(let k=0;k<64;k++){
       tick(Math.abs(tx-dx())>28?Math.sign(tx-dx()):0,k<13)
       if(k>8&&b.blocked.down)break
      }
      check(!s.firefly,'missed firefly '+tx)
     }
     if(z===0&&a.i===c.plan.grove.vine){
      const v=s.grove
      walk(v.x-70)
      for(let i=0;i<18;i++)tick(1)
      check(!v.cut&&dx()<=v.x-39,'closed vine failed to block')
      tick(0,false,true)
      if(opt.gather)for(let i=0;i<23;i++)tick(0,false,true)
      tick()
      check(v.cut,'blade missed the knot')
     }
     const wick=s.wicks.find(w=>w.l===a)
     if(wick&&!wick.automatic)light(wick)
     if(z===1&&opt.low&&j===5){
      walk(d.x+70);tick();check(Math.abs(b.bottom-d.y)<5,'miss low route')
     }else if(s.rings.some(r=>r.i===a.i&&r.required))swingTo(d,a.i)
     else if(a.x+a.w===d.x&&a.y===d.y)walk(d.x+30)
     else if(z===7&&j>=2&&j<=3){
      if(j===2){walk(a.x+a.w-155);for(let n=0;n<222&&s.shifts[0].age%3.65<3.16;n++)tick()}
      cross(a,d)
     }else if(c.wind?.includes(d.i)||d.gap>460){
      const wind=c.wind.includes(d.i),dash=z===4&&!wind
      stage=wind?'wind':dash?'dash':'glide'
      walk(a.x+a.w-24)
      for(let n=0;n<290;n++){
       act('dash',dash&&n===40)
       tick(dx()<d.x+44?1:0,dash?n<14||n>=21&&n<35:dx()<d.x+18)
       if(n>7&&b.blocked.down)break
      }
      act('dash',false);act('jump',false)
      check(Math.abs(b.bottom-d.y)<5,'target '+d.x+' at y '+d.y)
     }else cross(a,d,d.kind==='feather'?d.x+d.w/2:undefined)
    }
    if(!s.trial&&!s.stag){
     if(s.melody){
      check(s.melody.open,'missing '+s.melody.notes.filter(k=>!k.lit).map(k=>k.kind))
      check(createJourney(host,story,routes).data.melodies[c.stageID].length===s.melody.notes.length,'lost notes')
     }
     walk(s.finish);check(!s.leaving&&s.doorReady,'wait at final door');tick(0,false,true);step(79)
     if(z<=2)check(!data.feather,'second jump before first victory')
     if(z===0)check(s.grove.cut&&s.grove.lifted,'grove interactions missing')
     if(z===0)check(game.menu?.kind==='arrival'&&game.menu.destination===routes['C1-02'].name[0],'missing destination')
     if(!wardens[z]&&z!==guardian){check(data.cleared.includes(c.stageID)&&game.state==='modal','no exit');return ['OK',z,Math.round(s.elapsed),s.hp,s.cp]}
     s=game.level;b=s.b;P=s.c.path;check((s.trial||s.stag)&&data.duel,'no boss')
    }
    if(s.bird){
     stage='arena'
     cross(P[0],z===6?s.c.ledges[3]:P[1])
     walk(805)
     const a=s.bird
     check(game.track===(z===9?2:3),'battle BGM')
     const modes=fightBird(game,tick,message=>stage=message)
     check(!a.life&&s.trialWon&&a.tier===2&&data.feather,'duel hp '+a.life)
     check(modes.has('barrage')&&modes.has('summon')&&modes.has('shift')&&modes.has(['sweep','anchor','shuttle'][a.row]),'missing act')
     check(game.track===s.c.theme.music,'battle exit')
     cross(P[1],P[2]);walk(s.finish);check(!s.leaving&&s.doorReady,'wait at final door');tick(0,false,true);step(84);check(game.state==='modal'&&data.cleared.includes(c.stageID),'sample exit')
     return ['OK',z,'victory',s.hp]
    }
    check(s.stag&&game.track===2,'moon BGM')
    fightStag(game,tick,message=>stage=message)
    check(!s.stag.life&&s.sunrise,'keeper')
    cross(P[0],P[1]);walk(s.finish);check(!s.leaving&&s.doorReady,'wait at final door');tick(0,false,true);step(90)
    check(game.state==='modal'&&data.finished&&data.active===-1,'ending')
    return ['OK',z,'dawn',s.hp,data.lastEnding,data.fireflies.length,data.scenes.length]
   }catch(e){return ['FAIL',z,at,stage,e.message,Math.round(dx()),Math.round(b.bottom),s.hp,s.cp]}
  }
  const runs=gather?[0,1,2,3,4,6,7,9,8,11,12,13]:[0,1,2,14,3,4,6,15,7,9,8,11,16,12,13]
  const times=[0,0,0],old=[0,0,0]
  for(const z of runs){
   frames=0
   const id=Object.keys(routes).find(key=>routes[key].index===z)
   journeyAudit=audit(id,routes[id])
   const r=play(z,{gather,low:z===1&&!gather,first:z===0,side:z>=14})
   assert.equal(r[0],'OK',JSON.stringify(r))
   if(z===0||z===3||z===9||z===13){
    const expected={0:1,3:3,9:7,13:10}[z]
    const copy=createJourney(host,story,routes)
    assert.equal(copy.data.seen.length,expected,'encounters '+z)
    copy.bestiary()
    assert.equal(copy.menu.fieldGuide.filter(a=>a.name!=='?').length,expected)
   }
   if(id==='C3-04'){
    assert(keeperFrames>frames/2,'longer approach than keeper encounter')
    console.log('Keeper frames / stage',keeperFrames,frames)
   }
   if(id==='C3-01')console.log('Skyway airborne frames / play',skyAir,skyTotal)
   summaries.push(journeyAudit.finish())
   console.log(r.join(' '),frames)
   if(z<14){
    const chapter=z<4?0:z<8||z===9?1:2
    times[chapter]+=frames;old[chapter]+=baseline[+gather][z]
   }
  }
  assert.equal(roars.size,4)
  for(let i=0;i<4;i++)assert([...acts].filter(id=>Math.floor(id/16)===i).length>=12)
  console.log('Guardian drawings',acts.size)
  console.log('Guardian signatures', [...moves], 'answers', [...responses])
  assert.deepEqual([...moves].sort(),['eclipse','prism','undertow','wildfire'])
  for(const set of [departed,shock,responses,refilled,enraged,volleys])assert.deepEqual([...set].sort(),[0,1,2,3])
  assert.deepEqual([...persisted].sort(),[0,1,2,3],'active summons after casting')
  console.log('Four refills, early enrages, five pulses. Persistent summons in', [...persisted])
  if(!gather&&process.argv.includes('--route-report'))report(summaries)
  console.log('Chapter frames',times,old)
  // Timing is diagnostic. Routes must retain the interactions asserted in play().
  assert.deepEqual([data.cleared.length,data.memories,data.finished,data.scenes.length,data.facts.length,data.lastEnding],[gather?12:15,gather?0:7,true,gather?story.scenes.filter(c=>!c.stage_id.startsWith('M')).length:10,5,gather?'END.SEA':'END.FIRST'])
  const restored=createJourney(host,story,routes)
  assert.deepEqual([...restored.data.cleared].sort(),[...data.cleared].sort())
  assert.deepEqual(restored.data.armorSeen.slice().sort(),[4,8])
  assert.deepEqual(restored.data.defeats,data.defeats)
  assert(data.defeats.some(n=>n>0))
  for(const k of data.seen)assert.deepEqual([...restored.data.ranksSeen[k]].sort(),[...data.ranksSeen[k]].sort())
  assert.equal(restored.data.lastEnding,data.lastEnding)
 }
 assert.deepEqual([...heroFrames].sort(),[26,27,28,29,30,31,32,33])
 assert.deepEqual([...poses].sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i))
 assert.deepEqual([...turns].sort(),['fold','return','tilt'])
 console.log('OK 10 discoveries, 8 blade poses, 16 guardian poses, rotating surfaces, ability slots and item expiry')
}
run().catch(e=>{console.error(e.message, e.stack.split('\n').slice(1,5).map(l=>l.replace(/data:.*?(?=:\d+:\d+)/,'Journey')).join('\n'));process.exitCode=1})
