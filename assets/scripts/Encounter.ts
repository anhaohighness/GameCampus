import { animate, facing, scatter } from './Fauna'
// One clock per hostile action. All positions are world coordinates at 60 Hz.
// The schedule is deterministic so retries can be learned and replayed.
export const encounters={
 'C1-03':{row:0,max:128,score:'ash',bpm:112,minion:1,left:45,right:1894},
 'C2-02':{row:1,max:156,score:'tide',bpm:96,minion:3,left:45,right:1894},
 'C2-04':{row:2,max:172,score:'ice',bpm:120,minion:5,left:45,right:1894},
 'C3-04':{row:3,max:192,score:'moon',bpm:84,minion:9,left:22,right:1698}
}
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
const red=0xff6653,gold=0xffd477,cyan=0x7af6fc,white=0xfff9dc
const mix=(a,b,t)=>a+(b-a)*clamp(t,0,1)
const hue=[0xff833e,0x64effe,0xb0cfff,0xffda82]

export function createEncounter(s,h){
 const a=s.bird||s.stag,p=a.img||a.mask,c=encounters[s.c.stageID]
 const {row,max,minion,left,right}=c,moon=row===3,b=s.b
 const ink=s.add.graphics().setDepth(9),back=s.add.graphics().setDepth(3)
 const echo=s.add.image(0,0,'guardians').setDepth(7).setAlpha(.47).setVisible(false)
 const pet=s.add.image(0,0,'fauna').setDepth(8).setDisplaySize(79,73).setVisible(false)
 pet.pose=16+minion
 const floor=moon?547:473
 // Split the moon bridge into three load-bearing sections, keeping the
 // uninterrupted campaign path for exits and checkpoint coordinates.
 const platforms:any[]=[]
 function platform(x,w,y,texture){
  const land=s.add.image(x+w/2,y,texture).setOrigin(.5,row===1?.34:row===2?.45:.39).setDepth(5)
  land.width=w;land.height=86
  const l={x,y,w,base:y,land,enabled:true,kind:'arena',material:0}
  platforms.push(l);s.c.ledges.push(l)
 }
 if(row===0){platform(482,174,350,'ledge4');platform(1142,174,350,'ledge4')}
 if(row===1){platform(493,164,398,'ledge6');platform(1133,166,398,'ledge6');platform(829,155,377,'ledge6')}
 if(row===2){platform(474,128,356,'ledge2');platform(1193,129,356,'ledge2');platform(0,90,389,'ledge2');platform(0,90,389,'ledge2')}
 if(moon){
  const bridge=s.c.path[0]
  bridge.land.visible=false;bridge.enabled=false
  platform(42,154,409,'ledge3');platform(467,191,409,'ledge3')
  platform(0,217,547,'ledge3');platform(217,232,547,'ledge3');platform(449,611,547,'ledge3');platform(1060,730,547,'ledge3')
  for(const ledge of platforms.slice(2)){ledge.land.width=ledge.w+4;ledge.land.height=148}
 }
 // Side routes stay walkable during attacks. Disappear after the fight
 // so the original exit jump and its checkpoint remain unambiguous.
 const wings=platforms.length
 if(moon){
  platform(1130,219,394,'ledge3');platform(1424,202,310,'ledge3')
 }else{
  const tile=['ledge4','ledge6','ledge2'][row]
  platform(308,159,526,tile)
  platform(62,235,388-row*11,tile)
  platform(323,172,268,tile)
  platform(1410,203,327+row*14,tile)
  platform(1693,190,232+row*18,tile)
 }
 const move=(i,y,on=true,x=platforms[i].x)=>{
  const l=platforms[i]
  if(on&&l.enabled&&b.support===l&&b.velocity.y>=0)b.center.y+=y-l.y
  l.enabled=l.land.visible=on;l.land.angle=0;l.y=y;l.x=x;l.land.setPosition(x+l.w/2,y)
 }
 const shot=(type,x,y,vx,vy=0,life=2)=>a.shots.push({type,x,y,vx,vy,life,gold:type==='gold',back:false})
 const cue=(zh,en)=>a.cue=h.tr(zh,en)
 const line=(x,y,u,v,color=red,w=3)=>ink.lineStyle(w,color,.91).lineBetween(x,y,u,v)
 const ring=(x,y,r,color=gold)=>ink.lineStyle(3,color,.92).strokeCircle(x,y,r)
 function mark(x,y,r=42){
  ink.fillStyle(red,.16).fillRect(x-r,y-210,r*2,210)
  ink.lineStyle(3,red).strokeEllipse(x,y,r*2,18)
  for(let j=-1;j<=1;j++)line(x+j*18-5,y-18,x+j*18+5,y-4)
 }
 const damage=n=>{
  if(a.phase!=='fight'||s.dying||s.immune>0||s.dashing>0)return
  h.hurt(s,Math.ceil(n*(1.19+.08*a.tier)))
  if(s.dying)return
  s.affliction=row;s.control=[.35,.58,1.04,1.12][row]
  if(row===0)b.setVelocity((b.center.x<p.x?-1:1)*230,-190)
  if(row===1)b.setVelocityX(clamp((p.x-b.center.x)*2,-320,320))
  h.burst(s,b.center.x,b.center.y,13,hue[row])
 }
 function clear(){
  a.shots=[];a.anchor=null;a.web=null;a.pillars=[];a.trapped=false;a.vent=0;a.dismissed=false
  echo.visible=pet.visible=false;ink.clear();back.clear()
  if(row===2){move(2,389,false);move(3,389,false)}
 }
 function reset(){
  clear()
  Object.assign(a,{...c,life:s.trialWon?0:max,age:0,clock:0,round:0,tier:0,hit:0,spent:false,
   phase:s.trialWon?'done':moon?'intro':'sleep',mode:'',queue:[],cue:'',skip:false,poseAge:0,
   assisted:!!s.assisted,low:0,duck:0,pose:0,serial:0,high:false,helped:false})
  p.setPosition(moon?872:1140,moon?284:265).setAngle(0).clearTint().setVisible(moon&&!!a.life)
  a.aura.visible=p.visible
  for(const [i,l] of platforms.entries())move(i,l.base,i>=wings|| (moon?i>=2:row===0||i<2))
  for(const wind of s.winds)wind.active=false
  if(moon&&a.life)begin('intro',1.65)
 }
 function begin(mode,span){
  a.mode=mode;a.serial++;a.span=span;a.clock=0;a.fired=false;a.second=false
  a.sx=p.x;a.sy=p.y;a.dir=b.center.x>p.x?1:-1
  // Recenter the next attack around the occupied wing, never after lock-on.
  const bx=b.center.x
  a.mid=bx<460?497:bx>1340?1458:897
  a.target=clamp(bx,left+31,right-31)
  a.tx=clamp(bx+(bx<a.mid?178:-178),left+134,right-145)
  a.origin=bx>875?944:813
  a.travel=bx>875?1:-1
  a.spent=false;a.pose=0
  if(mode==='rest'){
   a.span=.32+Math.max(span,s.rest+.85)+(s.assisted?.4:0)
   a.tx=clamp(p.x,Math.max(171,bx-316),Math.min(1764,bx+316));a.ty=419
   a.shots=[];a.web=null
   h.burst(s,p.x,p.y,12,gold)
  }
  if(mode==='feathers')a.feathers=new Set()
  if(mode==='barrage'){a.boltsSent=0;a.lockX=bx}
  if(mode==='summon'){
   a.joined=false
   a.from=clamp(bx+(bx<(moon?842:940)?348:-348),left+40,right-40)
   a.to=b.center.x;a.end=b.center.y
   if(row===2)a.to=a.from
  }
  if(mode==='fall'){
   a.pillars=[];a.shattered=false
   a.first=clamp(a.target,178,1734)
   a.other=a.first+(a.first<895?181:-181)
  }
  if(mode==='sweep'||mode==='slam'||mode==='shuttle'){
   a.start=bx<a.mid-12?a.mid+403:a.mid-404
   a.sign=a.start>a.mid?-1:1
   a.far=a.start+a.sign*807
  }
  if(mode==='gold'||mode==='thorn'||mode==='mirror'||mode==='last'){
   a.duck=1.15;h.fx(mode==='thorn'?355:880,822)
  }
  if(mode==='dive')a.trapped=false
  if(mode==='anchor')a.anchor=null
 }
 function next(){
  if(!a.queue.length){
   const n=a.round++,two=a.tier===1,rage=a.tier===2
   const q=a.queue
   const add=(name,span)=>q.push([name,span])
   if(rage&&n%2===0)add('barrage',4.68)
   if(two&&n%2===1&&!a.skip&&s.pack.filter(m=>m.summoned&&!m.gone).length<2)add('summon',moon?3.45:3.08)
   a.skip=false
   if(!moon)add('roam',rage?.65:1.05)
   if(row===0){
    if(rage)add('sweep',2.18)
    else if(n%2===1)add('feathers',2.45)
    add('dive',1.55)
    if(two)add('embers',1.68)
    add('rest',rage?2.4:2.0)
   }else if(row===1){
    if(!rage&&n%2===1)add('anchor',2.08)
    if(two&&n%2===0)add('jet',1.84)
    add('slam',rage?4.34:two?3.98:2.54)
    add('rest',two?2:rage?2.2:1.8)
   }else if(row===2){
    add('fall',two?2.23:1.8)
    add('shuttle',rage?4.5:2.42)
    add('rest',rage?2.2:1.8)
   }else{
    if(n||a.tier)add('thorn',3.26)
    if(rage||(!two&&n%3===2))add('thorn',3.64)
    add(rage?'last':two&&!(n%2)?'mirror':'gold',4.65)
   }
  }
  const [name,span]=a.queue.shift()
  begin(name,span)
 }
 // Precision, earned openings and reflected moonlight bypass part of the shell.
 function wound(){
  const precision=Math.abs(p.y-b.center.y)<52&&Math.abs(p.x-b.center.x)<155
  const bonus=a.trapped||a.shattered||a.skip
  const raw=moon?(a.mode==='mirror'?51:43):30+Math.min(9,Math.floor(Math.max(0,s.charge-.32)*28))+(precision?5:0)
  const amount=raw+(bonus?6:0)-(a.tier===1?3:0)
  if(!a.life||a.spent||a.phase!=='fight')return
  a.spent=true;a.hit=.28
  a.life=Math.max(a.tier===0?1:0,a.life-amount)
  h.labelPop(s,p.x,p.y-65,'−'+amount,bonus?'#75fff2':'#ffe395')
  s.helpTimer=0;a.duck=.45
  h.burst(s,p.x,p.y,22,hue[row]);s.cam.shake(105,.004)
  if(!a.life){
   clear();a.phase='done';s.trialWon=true
   for(const w of s.winds)w.active=false
   for(const [i,l] of platforms.entries())move(i,l.base,moon&&i>=2&&i<wings)
   h.finish(p,row);return
  }
  if(a.tier===0&&a.life<=max*.25||a.tier===1&&a.life<=max*.48){
   a.rebuild=a.life
   clear();a.tier++;a.round=0;a.queue=[];a.phase='shift'
   begin('shift',a.tier===2?1.3:2.12)
   h.fx(660,124);h.burst(s,p.x,p.y,34,gold)
  }else{a.queue=[];echo.visible=pet.visible=false;begin('recoil',.73)}
 }
 function strike(hit,inside){
  if(a.phase!=='fight'||moon)return
  for(const bolt of a.shots)if(bolt.type==='feather'&&inside(bolt.x,bolt.y)){
   bolt.life=0;hit(bolt.x,bolt.y)
  }
  if(pet.visible&&inside(pet.x,pet.y)){
   scatter(s,pet,b.center.x,minion,h.data.reduced);pet.visible=false;a.dismissed=true;hit(pet.x,pet.y)
   if(!a.helped){s.hp=Math.min(s.maxHP,s.hp+10);a.helped=true}
  }
  if(a.web&&inside(a.web,floor-42)){hit(a.web,floor-42);a.web=null}
  if(a.mode==='rest'&&!a.spent&&Math.abs(p.x-a.tx)<12&&inside(p.x,p.y)){
   hit(p.x,p.y);wound()
  }
 }
 function terrain(){
  const two=a.tier===1,rage=a.tier===2
  const shift=a.phase==='shift'?a.clock/a.span:1
  if(row===0){
   move(1,350+(a.tier?93*shift:0))
   if(a.phase==='shift'&&two)platforms[1].land.angle=16*Math.sin(shift*Math.PI)
   if(two)for(const x of [665,1127]){
    for(let i=-2;i<=2;i++){
     line(x+12*i,floor,x+16*i,423+7*Math.abs(i),0x90e8a8,5)
     ink.fillStyle(gold).fillEllipse(x+i*16,423+7*Math.abs(i),12,7)
    }
   }
  }
  if(row===1){
   const flood=two&&a.round%2===1
   const level=(flood&&a.mode!=='rest'&&a.mode!=='recoil')?1:0
   a.low+=clamp(level-a.low,-.014,.014)
   const y=531-98*a.low
   for(const i of [0,1,2])move(i,platforms[i].base-a.low*(i===2?41:25),i<2||!!a.tier)
   for(let i=0;i<12;i++)back.fillStyle(0x2087bb,.54-i*.045).fillRect(658-i*4,y+i*14,473+i*8,14)
   for(let j=0;j<16;j++){
    const x=665+j*29
    line(x,y+4*Math.sin(a.age*6+j),x+24,y+4*Math.sin(a.age*6+j+1),cyan,2)
    if(flood)ring(x,464-(a.age*64+23*j)%75,3,cyan)
   }
   if(flood&&a.low>.98&&a.mode==='slam'&&b.bottom>462&&b.center.x>667&&b.center.x<1125&&a.mode!=='rest'&&a.mode!=='recoil'){
    damage(8);if(!s.dying){b.setVelocityY(-711);b.setVelocityX(b.center.x<895?-255:255)}
   }
  }
  if(row===2){
   for(const [i,x] of [610,853,1096].entries())line(x,floor,x+88,floor,0xffc891,6)
   for(let i=0;i<2;i++){
    const item=a.pillars[i]
    move(i+2,392,!!item,item?item.x-45:0)
    if(item){
     ink.fillStyle(0x91dcfc,.67).fillTriangle(item.x-41,473,item.x,370,item.x+41,473)
     line(item.x-28,468,item.x+12,398,white)
    }
   }
   if(a.web){
    for(let i=0;i<5;i++)line(a.web-40+18*i,473,a.web-22+18*i,423,cyan,2)
    if(Math.abs(b.center.x-a.web)<46&&b.bottom>428)b.velocity.x*=.87
   }
  }
  if(moon){
   const lift=two?shift:rage?1-shift:0
   for(let i=0;i<2;i++)move(i,487-78*lift,lift>.04)
   for(const i of [2,4,5])move(i,547+29*lift)
   move(wings,487-93*lift,lift>.04);move(wings+1,510-167*lift,lift>.04)
   if(two)for(const x of [124,548,1240,1510]){
    ring(x,304,19,cyan)
    line(x-11,304,x,290,white);line(x,290,x+11,304,white)
   }
  }
  for(const w of s.winds){
   w.active=two||row===1&&rage
   if(row===1&&two&&a.round%2===0)w.active=a.vent>0
   if(!w.active)continue
   for(let j=0;j<11;j++){
    const x=mix(w.left,w.right,(j+.5)/11),y=floor-(a.age*112+47*j)%(floor-w.high)
    line(x,y,x,y+33,cyan,2)
   }
  }
 }
 function summon(t){
  const x=a.from
  if(t<1){
   a.dismissed=false
   ring(x,267,48-20*t,cyan);ring(x,267,24+t*11,gold)
   cue('召唤 · 注意发光的入口','Summon · Watch the glowing gate')
   return
  }
  if(a.dismissed)return
  if(!a.observed){h.observe(minion);a.observed=true}
  const u=clamp((t-1.8)/.55,0,1)
  if(t<1.8){
   a.petFace=facing(b.center.x-x,a.petFace)
   a.to=row===2?x:b.center.x;a.end=row===2?434:b.center.y
  }
  const y=moon?307:row===2?179:row===1?427:245
  const px=moon?x:mix(x,a.to,u),py=moon?y:mix(y,a.end,u)-(row===1?155*Math.sin(Math.PI*u):0)
  const pose=t<1.32?'watch':t<1.8||moon&&t>2.02&&t<2.25?'mark':'strike'
  animate(pet,minion,a.petFace,pose,t,px,py,79,73,Math.sin(Math.PI*u)*a.petFace*14)
  pet.visible=!a.joined
  if(t>=2.4){
   if(!a.joined){
    h.recruit(s,minion,pet.x,floor)
    a.joined=true;pet.visible=false
   }
   return
  }
  if(t<1.8)line(x,y,a.to,a.end)
  if(moon){
   if(t>=1.8&&!a.fired||t>=2.25&&!a.second){
    if(a.fired)a.second=true
    a.fired=true
    const v=Math.atan2(a.end-y,a.to-x)
    shot('quill',x,y,Math.cos(v)*620,Math.sin(v)*620,1.06)
   }
   cue('红羽 · 横移避开','Scarlet feathers · Sidestep')
  }else if(u>0&&pet.visible){
   if(row===2){if(u===1)a.web=x}
   else if(Math.hypot(b.center.x-pet.x,b.center.y-pet.y)<44)damage(9)
   if(row===1&&u===1)a.vent=1.7
  }
 }
 function ash(t,u){
  if(a.mode==='feathers'){
   cue('火羽 · 穿过空隙或挥刃','Plumes · Weave through or slash')
   a.pose=t<.85?1:2
   const angle=Math.atan2(442-p.y,a.target-p.x)
   for(let i=-1;i<=1;i++){
    const v=angle+i*.41,dx=Math.cos(v),dy=Math.sin(v)
    if(t<.85)line(p.x,p.y,p.x+dx*320,p.y+dy*320,cyan,2)
    if(t>=.85+(i?0:.35)&&!a.feathers.has(i)){
     a.feathers.add(i);shot('feather',p.x,p.y,dx*390,dy*390,1.45)
    }
   }
  }else if(a.mode==='sweep'){
   cue('贴地掠袭 · 起跳','Low pass · Jump')
   line(a.start,436,a.far,436)
   a.pose=t<1?1:2
   if(t<1)p.setPosition(mix(a.sx,a.start,t),mix(a.sy,429,t))
   else{
    p.setPosition(mix(a.start,a.far,(t-1)/1.18),429-160*Math.max(0,(t-1.86)/.32))
    if(Math.hypot(p.x-b.center.x,p.y-b.center.y)<55)damage(16)
   }
  }else if(a.mode==='dive'){
   a.pose=t<1.05?1:2
   if(t<1.05){
    cue('锁定 · 引它撞向绿藤','Lock · Lure it into vines')
    if(a.tier!==1)cue('锁定 · 走出红圈','Lock · Move out of the circle')
    line(p.x,p.y,a.target,433);mark(a.target,471,54)
   }else{
    p.setPosition(mix(a.sx,a.target,(t-1.05)*2),mix(a.sy,433,(t-1.05)*2))
    p.angle=a.dir*28*Math.sin(Math.PI*(t-1.05)*2)
    if(Math.hypot(b.center.x-p.x,b.center.y-p.y)<58)damage(18)
   }
  }else if(a.mode==='embers'){
   a.pose=3
   if([665,1127].some(x=>Math.abs(a.target-x)<74)){
    h.burst(s,p.x,431,16,0x9affaa);begin('rest',2.65);a.trapped=true;return
   }
   cue('地火 · 跳过再靠近','Embers · Jump then approach')
   if(t<.8)ring(p.x,460,28+t*53,red)
   else if(!a.fired){a.fired=true;for(const d of [-1,1])shot('ember',p.x,449,d*660,0,.87)}
  }
 }
 function tide(t,u){
  if(a.mode==='anchor'){
   cue('引锚落地 · 用它挡浪','Place the anchor to block a wave')
   const v=clamp((t-.95)/.93,0,1)
   a.pose=v?2:1
   mark(a.target,472)
   const arc=q=>mix(p.y,438,q)-204*Math.sin(Math.PI*q)
   for(let j=0;j<=20;j++)ink.fillStyle(gold).fillCircle(mix(p.x,a.target,j/20),arc(j/20),3)
   const x=mix(p.x,a.target,v),y=arc(v)
   ring(x,y,17);line(x,y,x,y+32,gold,7);line(x-22,y+27,x+22,y+27,gold,6)
   if(v===1&&!a.fired){
    a.anchor=a.target;a.fired=true
    if(Math.abs(b.center.x-a.target)<45&&b.bottom>413)damage(16)
   }
  }
  if(a.mode==='jet'){
   cue('喷泉 · 离开气泡','Geyser · Leave the bubbles')
   a.pose=t<1.15?1:2
   if(t<1.15)mark(a.target,470)
   else{
    const y=470-240*Math.sin((t-1.15)*Math.PI/.69)
    line(a.target,470,a.target,y,cyan,46)
    if(Math.abs(b.center.x-a.target)<39&&b.bottom>y)damage(14)
   }
  }
  if(a.anchor){
   line(a.anchor,471,a.anchor,402,0x385784,24)
   ring(a.anchor,403,14);line(a.anchor-28,452,a.anchor+28,452,gold,7)
  }
  if(a.mode==='slam'){
   const backAt=a.tier===2?2.97:2.65
   p.x=mix(a.sx,a.start,t/.87);p.y=406
   a.pose=t<1?1:2
   if(t<1){cue('举钳 · 跳过浪头','Claw · Jump the wave');line(a.start,469,a.far,469)}
   else if(!a.fired){a.fired=true;shot('wave',a.start,450,a.sign*670)}
   if(a.tier&&t>backAt-.95){
    cue('回浪 · 换边或乘风','Undertow · Switch sides or use the wind')
    if(!a.second)ring(a.far,448,33,cyan)
    if(t>backAt&&!a.second){a.second=true;shot('wave',a.far,450,-a.sign*690)}
   }
  }
 }
 function frost(t,u){
  const two=a.tier===1
  line(p.x,0,p.x,p.y,cyan,3)
  if(two&&!a.shattered&&a.mode!=='rest'&&a.mode!=='recoil'){
   echo.pose=p.pose;echo.visible=true
   echo.setPosition(clamp(p.x+(p.x<a.mid?334:-334),left+77,right-77),p.y).setDisplaySize(172,138).setFlipX(!p.flipX)
   for(let i=0;i<p.y;i+=28)line(echo.x,i,echo.x,i+13,cyan,2)
  }else echo.visible=false
  if(a.mode==='fall'){
   cue(two?'双落冰 · 实线是真身':'引开冰锥 · 留作掩体',two?'Twin fall · Follow the solid thread':'Bait the spike · Keep the cover')
   a.pose=t<.95?1:2
   for(let i=0;i<(two?2:1);i++){
    const x=i?a.other:a.first,v=(t-.95-i*.48)/.49
    if(v<0){mark(x,473);line(x,147,x,461,red,1)}
    else if(v<1){
     const y=mix(139,473,v)
     ink.fillStyle(0xa6eeff).fillTriangle(x-31,y-97,x+31,y-97,x,y)
     if(Math.abs(b.center.x-x)<42&&b.bottom>y-90&&b.top<y)damage(18)
    }else if(!a.pillars[i])a.pillars[i]={x}
   }
  }
  if(a.mode==='shuttle'){
   a.pose=t<1?1:2
   cue('冰梭 · 躲在冰柱后或起跳','Shuttle · Take cover or jump')
   if(t<1||t>2.48&&t<3.13)line(a.start,437,a.far,437)
   if(t>=1&&!a.fired){a.fired=true;shot('shard',a.start,441,a.sign*685)}
   if(a.tier===2&&t>3.13&&!a.second){a.second=true;shot('shard',a.far,441,-a.sign*685)}
  }
 }
 // Each pulse commits its position on the first warning frame.
 // Two vertical patterns and two traveling patterns have distinct safe lanes.
 function barrage(t){
  const beat=.87,index=Math.floor(t/beat),u=t/beat-index
  const col=hue[row]
  a.pose=u<.68?1:2
  cue(['炎柱 · 看准落点横移','回浪 · 换边跳过','霜牢 · 从夹缝穿过','月光 · 连跳或冲刺'][row],
      ['Fire pillars · Sidestep','Tide · Jump the return','Frost · Thread the gap','Moonlight · Jump or dash'][row])
  if(index>=5)return
  if(a.boltsSent===index){
   a.boltsSent++;a.lockX=b.center.x
   if(row===1||moon){
    const dir=(index%2?-1:1)*(a.target<850?1:-1)
    shot(moon?'ray':'wave',b.center.x-dir*430,floor-26,dir*(moon?680:595),0,1.65)
   }
  }
  if(row===1||moon){
   const water=row===1?1:0
   for(let i=0;i<2;i++)move(i,(water?390:423)+38*Math.sin(t*3.6+i*Math.PI))
   return
  }
  const x=a.lockX,hot=u>.68&&u<.9
  if(row===2)for(let i=0;i<2;i++)move(i+2,389,true,x+(i?121:-211))
  if(!row)move(0,350+68*Math.sin(t*3))
  for(const at of row===0?[x]:[x-86,x+86]){
   const half=row===0?50:35
   ink.fillStyle(col,hot?.66:.14).fillRect(at-half,68,half*2,floor-68)
   for(const side of [-1,1])line(at+side*half,68,at+side*half,floor,col,hot?5:2)
   ring(at,floor-8,14+half*(1-u),hot?white:col)
   if(hot){
    line(at,68,at,floor,white,12)
    if(Math.abs(b.center.x-at)<half+9)damage(14)
   }
  }
 }
 function keeper(t,u){
  const upper=a.mode==='mirror',last=a.mode==='last',thorn=a.mode==='thorn'
  const fire=last?1.58:upper?1.7:thorn&&a.span>3.5?1.42:1.04
  const y=thorn?531:upper?366:503,col=thorn?red:gold
  const edge=a.travel<0?36:1684
  a.pose=t<fire?1:2
  if(thorn)cue('红刺 · 跳过','Crimson · Jump')
  else if(upper)cue('乘风先接 · 或等金光折回下层','Intercept above or wait for the lower reflection')
  else cue(last?'最后一道月光 · 轻点弹反':'金色双环 · 轻点弹反',last?'Last moonbeam · Parry':'Gold rings · Tap to parry')
  if(t<fire){
   line(edge,y,a.origin,y,col,2)
   if(upper){line(edge,y,edge,503,cyan,2);line(edge,503,a.origin,503,cyan,2)}
   ring(p.x,p.y+74,34+27*(1-t/fire),col)
   if(!thorn)ring(p.x,p.y+74,44+27*(1-t/fire),gold)
   else for(let i=0;i<8;i++)ink.fillStyle(red).fillTriangle(a.origin+a.travel*(55+i*85),y,a.origin+a.travel*(71+i*85),y-17,a.origin+a.travel*(86+i*85),y)
  }else if(!a.fired){
   a.fired=true;shot(thorn?'thorn':'gold',a.origin,y,a.travel*(thorn?441:last?304:upper?510:365),0,6)
   a.shots[0].upper=upper
  }
 }
 function projectiles(dt){
  for(const q of a.shots){
   q.life-=dt
   if(q.life<=0)continue
   if(q.wait>0){q.wait-=dt;ring(a.origin,503,26+18*q.wait);continue}
   q.x+=q.vx*dt;q.y+=q.vy*dt
   const {x,y,type}=q,d=Math.hypot(b.center.x-x,b.center.y-y)
   if(type==='gold'){
    ink.fillStyle(gold).fillCircle(x,y,18).fillStyle(white).fillCircle(x,y,9)
    ring(x,y,26);ring(x,y,33)
    if(q.back){
     line(x,y,x+a.travel*63,y+7,gold,5);q.y+=(p.y-y)*dt*6
     if((p.x-x)*a.travel>=0){wound();a.shots=[];break}
    }else if(d<199&&Math.abs(b.center.y-y)<88&&s.parry>0){
     s.parry=0;q.back=true;q.vx=-a.travel*905
     if(q.upper)a.skip=true
     h.impact(s,x,y,true);h.fx(880,882);a.duck=.5
    }else if(q.upper&&(x<30||x>1689)){
     q.upper=false;q.x=a.origin;q.y=503;q.vx=a.travel*351;q.wait=.92;h.fx(880,882)
    }else if(!q.upper&&d<37){damage(14);q.life=0}
    if(x<0||x>1726)q.life=0
   }else if(type==='feather'||type==='quill'){
    const col=type==='quill'?red:cyan
    line(x,y,x-q.vx*.067,y-q.vy*.067,col,10);ring(x,y,9,col)
    if(d<30){damage(8);q.life=0}
    if(y>=floor)q.life=0
   }else{
    const fire=type==='ember',wave=type==='wave',ice=type==='shard'
    const col=fire||type==='thorn'?red:cyan
    if(type==='ray'||wave){
     const dir=Math.sign(q.vx)
     for(let j=0;j<6;j++)line(x-j*dir*18,floor-38-j*3,x-(j+1)*dir*18,floor-41-j*3,moon?gold:cyan,10-j)
     ring(x,floor-28,25,white);ring(x,floor-28,33,moon?gold:cyan)
    }
    if(wave&&a.anchor&&Math.abs(x-a.anchor)<21){
     a.anchor=null;q.life=0;h.burst(s,x,y,12,cyan);continue
    }
    if(ice&&a.pillars.some(k=>Math.abs(k.x-x)<26)){
     q.life=0;a.shattered=true;echo.visible=false;h.burst(s,x,y,14,cyan)
     if(a.tier!==2||a.second)a.pillars=[]
     continue
    }
    for(let i=0;i<4;i++){
     const xx=x-i*13*Math.sign(q.vx)
     ink.fillStyle(i%2?col:white).fillTriangle(xx-13,floor,xx+6,floor-56+i*8,xx+15,floor)
    }
    if(Math.abs(x-b.center.x)<37&&b.bottom>floor-51&&!q.hit){damage(wave?17:fire?10:ice?12:18);q.hit=true}
    if(x<left-25||x>right+50)q.life=0
   }
  }
  a.shots=a.shots.filter(q=>q.life>0)
 }
 function step(dt){
  ink.clear();back.clear()
  if(a.phase==='done')return
  if(s.control>0){
   const x=b.center.x,y=b.center.y
   ring(x,y,37+Math.sin(a.age*13)*4,hue[row])
   if(row===1)b.velocity.x+=clamp(p.x-x,-90,90)*.12
   if(row===2)for(let i=-1;i<=1;i++)line(x-19+i*9,y+12,x+14+i*9,y+25,cyan,3)
  }
  a.vent=Math.max(0,(a.vent||0)-dt)
  a.duck=Math.max(0,a.duck-dt)
  if(a.phase==='sleep'){
   if(b.center.x<492)return
   a.phase='intro';begin('intro',2);h.tune(row===2?2:3)
   p.visible=a.aura.visible=true
  }
  b.center.x=clamp(b.center.x,left,right)
  a.age+=dt;a.clock+=dt;a.hit=Math.max(0,a.hit-dt);p.angle=0
  if(a.clock>=a.span&&!(moon&&a.shots.some(q=>q.gold))){
   if(a.phase==='shift'&&a.tier===1)a.life=max
   a.phase='fight';pet.visible=false;echo.visible=false
   next()
  }
  const t=a.clock,u=clamp(t/a.span,0,1)
  terrain()
  for(const edge of [left-17,right+17]){
   line(edge,163,edge,floor+46,hue[row],2)
   for(let i=0;i<7;i++){
    const y=floor-(i*47+a.age*51)%329
    ink.fillStyle(hue[row],.84).fillCircle(edge,y,3)
   }
  }
  if(a.phase==='intro'||a.phase==='shift'){
   a.pose=a.phase==='shift'?1:0
   p.setPosition(mix(a.sx,moon?862:clamp(956,b.center.x-395,b.center.x+395),u),mix(a.sy,moon?282:290,u))
   if(a.phase==='intro')cue(h.name,h.name)
   else{
    if(a.tier===2)cue('连续光潮 · 准备闪避','Watch the light pulses')
    else cue(['折枝 · 引它撞藤','涨潮 · 借风上浮台','镜裂 · 认准实线','月桥 · 留心折射'][row],['Broken boughs · Bait the dive','High tide · Ride the updraft','Mirrors · Find the solid silk','Moon bridge · Watch the reflection'][row])
    if(a.tier===1)a.life=Math.round(mix(a.rebuild,max,u*u*(3-2*u)))
    for(let i=0;i<16;i++){
     const v=i*Math.PI/8+u*5,r=(a.tier===1?1-u:u)*244+42
     line(p.x+Math.cos(v)*r,p.y+Math.sin(v)*r,p.x+Math.cos(v+.1)*(r+20),p.y+Math.sin(v+.1)*(r+20),a.tier===1?cyan:red,4)
    }
    p.angle=8*Math.sin(u*6.28)
    for(let k=0;k<3;k++)ring(p.x,p.y,50+((u+k/3)%1)*185,hue[row])
   }
  }else if(a.mode==='rest'){
   a.pose=3;echo.visible=false
   const v=clamp(t/.31,0,1)
   p.setPosition(mix(a.sx,a.tx,v),mix(a.sy,a.ty,v))
   ink.lineStyle(4,gold).strokeEllipse(p.x,469,153,19)
   cue(a.trapped?'缠藤困住 · 蓄力斩':'破绽 · 蓄力松手',a.trapped?'Snared · Charge your blade':'Opening · Charge and release')
  }else if(a.mode==='recoil'){
   a.pose=3;p.angle=-12*Math.sin(u*Math.PI)
   p.setPosition(a.sx,a.sy-21*Math.sin(u*Math.PI))
   cue('命中','Hit')
  }else if(a.mode==='summon'){a.pose=1;summon(t)}
  else if(a.mode==='roam'){
   a.pose=0;cue('观察起手','Watch the windup')
   p.setPosition(mix(a.sx,a.tx,u),mix(a.sy,row===1?408:262,u))
  }else if(a.mode==='barrage')barrage(t)
  else if(moon)keeper(t,u)
  else if(row===0)ash(t,u)
  else if(row===1)tide(t,u)
  else frost(t,u)
  projectiles(dt)
  if(!a.life)return
  if(a.pose===2||a.hit>0){
   const v=a.age*6,scale=a.hit>0?1-a.hit/.28:(a.age*2)%1
   for(let i=0;i<10;i++){
    const u=v+i*Math.PI/5,x=p.x+Math.cos(u)*(74+scale*57),y=p.y+Math.sin(u)*(61+scale*47)
    line(x,y,x+Math.cos(u)*18,y+Math.sin(u)*18,a.hit>0?gold:hue[row],3)
   }
  }
  if(a.tier===2){
   const r=106+7*Math.sin(a.age*9)
   for(let i=0;i<12;i++){
    const v=a.age+i*Math.PI/6
    ink.fillStyle(red,.86).fillCircle(p.x+r*Math.cos(v),p.y+r*Math.sin(v),4)
   }
  }
  p.setTint(a.hit>0?white:a.mode==='rest'?0xffdf98:a.tier===2?0xffab92:0xffffff)
  a.aura.setPosition(p.x,p.y).setTint(a.tier===2?red:hue[row]).setAlpha(a.mode==='rest'?.3:.68)
  h.perform(s,a,row,a.pose,b.center.x>p.x?1:-1)
  const edge=p.x-s.cam.scrollX
  if(edge<51||edge>1229){
   const dir=edge<51?-1:1,x=s.cam.scrollX+640+dir*584,y=261
   ink.fillStyle(0x05182f,.92).fillCircle(x,y,27)
   ink.fillStyle(a.pose===1?red:gold).fillTriangle(x+15*dir,y,x-10*dir,y-13,x-10*dir,y+13)
  }
 }
 return {step,reset,strike}
}
