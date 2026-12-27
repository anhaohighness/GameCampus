// Stable campaign indices keep legacy lantern saves valid. Extra ledges are a separate layer.
const regions=[
 {title:['暮秋林','Autumn'],mat:4,bg:'forest',hue:0xffb491,music:0,light:0xffbc65},
 {title:['雨岩峡','Rain Gorge'],mat:6,bg:'cave',hue:0x97e8ed,music:1,light:0x76f8ed},
 {title:['镜霜湖','Frost Lake'],mat:2,bg:'forest',hue:0xa4d7ff,music:3,light:0xe0fbff},
 {title:['月晶境','Moonstone'],mat:3,bg:'cave',hue:0xd3baff,music:2,light:0xe3c0ff}
]
function regionOf(z,i){
 if(i)return 3
 if(z>guardian)z=glades[z-14]
 return z<3?0:z<7?1:z<10?2:3
}
const wardens={2:['烬羽巡猎者','Ashwing',5],6:['潮汐铠王','Tidebreaker',6],9:['镜霜织母','Frostweaver',7]}
function buildRoute(z,i,arena){
 const region=regionOf(z,i),theme=regions[region]
 let c
 if(arena)c=prologue()
 else if(z)c=woodMap(z)
 else{
  const source=chapters[i],path=source.path.map(l=>({...l}))
  c={...source,path,ledges:[...path,...source.ledges.slice(path.length).map(l=>({...l}))]}
 }
 c.region=region;c.theme=theme;c.hue=i===2?0xffdfea:theme.hue
 c.bg=i===2?'dawn':theme.bg
 c.rooms=[]
 if(arena||z===guardian)return c
 // Place each detour in a hand-picked gap. Keep mechanism, bell and checkpoint indices.
 const plans=[
  [[0,'spire'],[10,'thorn']],
  [[0,'shelf'],[3,'saw']],
  [[0,'steam'],[4,'helix']],
  [[0,'saw'],[4,'shelf']],
  [[0,'helix'],[3,'steam']],
  [[0,'steam'],[4,'spire']],
  [[0,'shelf'],[4,'saw']],
  [[0,'helix']],
  [[0,'saw'],[4,'shelf']],
  [[0,'steam']],
  [[0,'helix'],[3,'saw']],
  [[0,'shelf'],[3,'steam']],
  [[0,'saw']],[],
  [[0,'shelf']],[[0,'steam']],[[0,'helix']]
 ]
 const layout=i===1?[[0,'helix'],[10,'saw']]:i===2?[[2,'steam'],[9,'spire']]:plans[z]
 for(const [index,kind] of layout){
  // Move to a nearby ordinary gap if the next span is reserved for a mechanism.
  const valid=j=>{
   const a=c.path[j],b=c.path[j+1]
   return b&&b.gap<500&&!['bat','thorn'].includes(a.tag)&&!(c.plates||[]).includes(j)
    &&!(c.cracks||[]).includes(j)&&!(c.orbs||[]).includes(j)&&!(c.choirs||[]).some(q=>q.bells.includes(a))
    &&!(c.bridges||[]).some(([k])=>k===j)&&!(i===1&&[1,5,11,15,16].includes(j))
    &&!(i===2&&[4,6,15,17].includes(j))&&!c.rooms.some(r=>r.index===j)
  }
  let j=index
  while(j<c.path.length&&!valid(j))j++
  if(j>=c.path.length)throw Error('No gap '+z+' '+kind)
  const prev=c.path[j],edge=prev.x+prev.w,X=edge+94
  const room={index:j,kind,X,steps:[],first:!i&&!z&&!j}
  const add=(dx,w,y)=>{const l={x:X+dx,w,y,k:0,extra:true};room.steps.push(l);return l}
  if(['spire','shelf','helix'].includes(kind)){
   room.fold=true
   if(!i&&[3,6,11,14].includes(z)){
    add(0,253,525);add(410,199,425);add(738,173,335)
    add(467,153,227);add(824,208,304);room.lock=X+1090;add(1157,310,prev.y)
   }else if(kind==='spire'){
    add(0,263,526);add(343,183,407);add(103,163,293);add(352,180,179)
    room.lock=X+578;add(635,325,prev.y)
   }else if(kind==='shelf'){
    add(0,296,532);add(394,206,433);add(118,177,309);add(403,162,201)
    add(700,196,339);room.lock=X+947;add(1012,331,prev.y)
   }else{
    add(0,252,545);add(368,236,441);add(147,142,329);add(429,186,220)
    add(729,209,421);add(565,132,308);add(834,176,191)
    room.lock=X+1040;add(1088,345,prev.y)
   }
  }else{
   room.Y=clamp(prev.y+22,407,521)
   room.deck=add(0,1120,room.Y)
   room.deck.deck=true;room.press=!i&&[3,5,9,12,15].includes(z)
   room.lock=X+627
   add(1218,319,prev.y)
  }
  const end=room.steps.at(-1);room.end=end.x+end.w
  const delta=room.end-edge
  for(const l of c.ledges)if(l.x>=edge)l.x+=delta
  for(const q of c.choirs||[])if(q.end>=edge)q.end+=delta
  c.width+=delta
  if(c.ledges===c.path)c.ledges=[...c.path]
  c.ledges.push(...room.steps)
  c.rooms.push(room)
 }
 return c
}
function resetRooms(s){
 for(const r of s.c.rooms){
  if(!r.fold){
   r.sentry??=s.add.image(r.X+531,r.Y-57,'sentry').setDepth(9).setDisplaySize(120,119)
   if(r.kind!=='steam')r.saw??=s.add.image(r.X,r.Y-32,'disc').setDepth(9).setDisplaySize(74,74)
   r.sentry.visible=!r.press&&r.index>=s.cp
  }
  r.done=r.index<s.cp;r.stage=r.done?r.steps.length-1:0;r.dead=!!r.press||r.done;r.warn=0
  if(r.fold)syncSteps(r)
 }
}
function climate(s){
 const {theme,region}=s.c
 s.bg.setTint(s.c.hue)
 const g=s.add.graphics().setDepth(3).setScrollFactor(0)
 const motes=Array.from({length:47},(_,j)=>({x:rand(0,1280),y:rand(0,760),k:rand(.55,1.65),a:j*3.71}))
 return t=>{
  g.clear()
  for(const p of motes){
   const y=(p.y+t*p.k*[59,335,55,28][region])%760-20
   const x=(p.x+1340+Math.sin(p.a+t)*27-y*(region===1?.17:.045))%1340-24
   if(!region){
    const a=Math.cos(t*2+p.a)*6
    g.fillStyle(p.k>1?0xff9a49:0xffdb7a,.78).fillTriangle(x-a,y-3,x+a,y+3,x+2,y+5)
   }else if(region===1)g.lineStyle(1.4,theme.light,.37).lineBetween(x,y,x-4,y+19)
   else if(region===2)g.fillStyle(theme.light,.78).fillCircle(x,y,p.k*1.75)
   else g.fillStyle(theme.light,.55).fillTriangle(x,720-y-6,x-2,720-y+3,x+2,720-y+3)
  }
 }
}
function seal(s,x,col){
 const g=s.ink,b=s.b
 g.lineStyle(15,col,.16).lineBetween(x,0,x,720).lineStyle(2,col,.93).lineBetween(x,0,x,720)
 for(let v=30;v<730;v+=74)g.lineStyle(2,col).strokeCircle(x,v,5)
 if(b.center.x>x-18&&b.center.x<x+94){
  const vy=b.velocity.y
  if(s.attached)stopTether(s)
  s.dashing=0;b.reset(x-19,b.center.y);b.setVelocity(0,vy);b.setAllowGravity(true)
 }
}
function onLedge(s,l){
 const b=s.b
 return (b.blocked.down||b.touching.down)&&Math.abs(b.bottom-l.y)<7&&b.center.x>=l.x-10&&b.center.x<=l.x+l.w+10
}
function syncSteps(r){
 for(const [j,l] of r.steps.entries()){
  const open=j<=r.stage
  l.floor.body.enable=open;l.land.setAlpha(open?1:.34)
 }
}
function stairRoom(s,r,t){
 const g=s.ink,steps=r.steps,b=s.b
 if(!r.done&&onLedge(s,steps[r.stage])){
  r.stage++;syncSteps(r);fx(410+67*r.stage,500+67*r.stage,.16,.04)
  if(r.stage===steps.length-1){
   r.done=true;bell();burst(s,b.center.x,b.bottom-25,25,0xffd184)
   if(r.first&&!data.feather){
    data.feather=true;save()
    s.tip(tr('轻羽觉醒 · 空中再按一次跳跃。向右落回林间。','Feather awakened! Jump again in midair. Descend right.'),4100)
   }else s.tip(tr('星径已亮 · 从右侧下落','Path unlocked. Drop to the right.'),1750)
  }else{
   const left=steps[r.stage].x<steps[r.stage-1].x
   s.tip(left?tr('向左折返 · 落到发光台面','Turn left onto the glowing ledge'):tr('沿金色路标向右跳','Follow the gold marker to the right'),1500)
  }
 }
 if(!r.done)seal(s,r.lock,0xffb46d)
 for(const [j,l] of steps.entries()){
  if(j===steps.length-1&&!r.done)continue
  const active=j===r.stage,col=j<r.stage?0x72f8da:active?0xffdb66:0xcce0ff
  const x=l.x+l.w/2,y=l.y-46+Math.sin(4*t)*5
  g.lineStyle(active?5:2,col,active?1:.55).lineBetween(l.x+9,l.y-4,l.x+l.w-9,l.y-4)
  if(active){
   g.lineStyle(2,col).strokeCircle(x,y,16)
   g.fillStyle(col).fillTriangle(x-8,y-4,x+8,y-4,x,y+7)
  }
 }
}
function guardHit(s,hit){
 for(const r of s.c.rooms){
  if(r.fold||r.dead)continue
  const x=r.X+531,y=r.Y-57
  if([[0,0],[-35,0],[0,-37],[-25,-25],[28,-21],[0,32]].some(([dx,dy])=>insideBlade(s,x+dx,y+dy))){
   r.dead=true;r.sentry.visible=false;hit(x,y)
   s.tip(tr('守卫已破 · 踩亮中间的青铜板','Sentry down. Land on the bronze plate.'),1700)
  }
 }
}
function gauntlet(s,r,t){
 const g=s.ink,b=s.b,X=r.X,Y=r.Y,u=b.center.x-X,h=Y-b.bottom
 if(!r.done){
  seal(s,r.dead?r.lock:X+465,r.dead?0xffce70:0xff6376)
  if(r.press){
   const phase=(t*.46+.13)%1
   const danger=phase>.72
   const head=Y-307+(danger?285*Math.sin((phase-.72)/.28*Math.PI):0)
   g.fillStyle(0x0e283d,.9).fillRoundedRect(X+473,head-57,116,54,7)
   g.lineStyle(5,0x898f8c).lineBetween(X+531,0,X+531,head-57)
   g.fillStyle(phase>.53?0xff6b47:0x88dfbc,.2).fillRect(X+475,head,110,Y-head)
   for(let n=0;n<6;n++){
    const x=X+477+n*18
    g.fillStyle(phase>.53?0xff6944:0x75eee8).fillTriangle(x,head-7,x+17,head-7,x+8,head+11)
   }
   if(u>450&&u<610&&danger&&b.center.y+23>=head-57&&b.center.y-23<=head+10&&s.immune<=0){
    hurt(s,16)
    if(!s.dying){b.reset(X+100,Y-26);b.stop();s.dashing=0;b.setAllowGravity(true)}
    return
   }
   if(!r.warn&&u>-64){r.warn=1;s.tip(tr('压闸变红即落下 · 趁青灯抢占中继板','Press falls on red. Land on the plate during green.'),3000)}
  }
  if(r.dead&&u>=458&&u<=611&&onLedge(s,r.deck)){
   r.done=true;bell();burst(s,X+531,Y-12,17,0x8affd9)
   s.tip(tr('中继板已亮 · 再跳过第二道陷阱','Plate lit. Jump the second trap.'),1700)
  }
 }
 if(!r.dead){
  if(u>-55&&u<247&&r.warn===0){
   r.warn=1;s.tip(tr('面朝右蓄力，跃过陷阱，靠近守卫再松手','Charge facing right. Leap and release near the sentry.'),3900)
  }
  r.sentry.setPosition(X+531,Y-57+3*Math.sin(t*5)).setAngle(4*Math.sin(t*3))
 }
 g.fillStyle(0x071d28).fillRoundedRect(X+452,Y-10,158,16,5)
 g.fillStyle(r.done?0x71ffe5:0xf5b65b).fillRoundedRect(X+455,Y-9,152,8,3)
 for(const [j,start] of [184,616].entries()){
  const x=X+start,w=j?282:262,phase=(t*.57+j*.49)%1
  const mode=r.kind==='thorn'?j:r.kind==='saw'?1+j:2-j*2
  const inside=u>start&&u<start+w
  g.fillStyle(0x290f23,.94).fillRect(x,Y-7,w,17)
  for(let i=0;i<w;i+=19)g.fillStyle(0xf45749).fillTriangle(x+i,Y,x+i+9,Y-20,x+i+18,Y)
  let danger=inside&&h>=-9&&h<19
  if(mode===1){
   const sx=x+40+(w-80)*(.5+.5*Math.cos(phase*6.283)),sy=Y-35
   r.saw.setPosition(sx,sy).setRotation(t*4)
   danger||=Math.hypot(b.center.x-sx,b.center.y-sy)<46
  }
  if(mode===2){
   const high=phase>.64?Math.sin((phase-.64)/.36*Math.PI)*98:0
   for(let k=0;k<5;k++){
    const px=x+61+k*34
    g.lineStyle(14,0xff9a59,phase>.44?.95:.3).lineBetween(px,Y-6,px,Y-23-high)
    if(high>5)g.lineStyle(4,0xffedab).lineBetween(px,Y-9,px,Y-16-high)
   }
   danger||=high>5&&u>start+48&&u<start+208&&h<high+23&&h>=-9
  }
  if(danger&&s.immune<=0){
   hurt(s,15)
   if(!s.dying){
    b.reset(X+(j&&r.done?531:101),Y-26);b.stop();s.dashing=0;b.setAllowGravity(true)
    s.tip(tr('陷阱击退 · 等锯齿移开或喷口回落','Knocked back. Time the saw or the vents.'),1500)
   }
   break
  }
 }
}
function updateRooms(s,t){
 for(const r of s.c.rooms)if(s.b.center.x>r.X-890&&s.b.center.x<r.end+870){
  if(r.fold)stairRoom(s,r,t)
  else gauntlet(s,r,t)
 }
}

// The shell sends a ground wave. The weaver marks a lane, then drops an icicle.
function warden(s,dt){
 const a=s.bird,p=a.img,b=s.b,g=s.mark,ice=s.z===9
 const span=(ice?3.86:4.32)-(a.life<=2?.61:0)
 if(a.clock>=span){a.clock=0;a.aim=null;a.round++}
 const u=a.clock/span,x=b.center.x
 if(u<.42){
  if(a.clock<=dt*1.2)a.side=x<895?1:-1
  const side=a.side||1
  p.x+=clamp(x+side*149-p.x,-(ice?414:235)*dt,(ice?414:235)*dt)
 }else if(a.aim==null){
  a.aim=clamp(x+clamp(b.velocity.x*.17,-50,50),490,1314)
  a.dir=x>p.x?1:-1;a.home=p.x
 }
 if(ice){
  p.y=384+16*Math.sin(a.age*3)-97*Math.max(0,Math.sin((u-.41)*5.31))
  if(u>=.42){
   const mark=a.aim
   g.fillStyle(0x98eaff,.16).fillRect(mark-44,100,88,372)
   g.lineStyle(2,0xff8570).lineBetween(mark-44,470,mark+44,470)
   const y=122+405*clamp((u-.64)/.16,0,1)
   if(u<.82)g.fillStyle(0xc4f9ff).fillTriangle(mark-29,y-92,mark+29,y-92,mark,y)
   if(u>.64&&u<.82&&Math.abs(x-mark)<46&&b.center.y<y+25&&b.center.y>y-114)hurt(s,19)
   if(u>.84)p.x+=clamp(2*mark-a.home-p.x,-710*dt,710*dt)
   p.x=clamp(p.x,500,1310)
  }
 }else{
  p.y=409+5*Math.sin(a.age*5)
  if(u>=.42&&u<.6)g.lineStyle(5,0xffc267).lineBetween(p.x,465,p.x+a.dir*445,465)
  if(u>=.6){
   const xx=p.x+a.dir*1630*(u-.6)
   for(let i=0;i<5;i++){
    const h=64-i*9,sx=xx-a.dir*i*17
    g.fillStyle(i%2?0x58d6df:0x93fdeb,.84).fillTriangle(sx-17,472,sx+18,472,sx,472-h)
   }
   if(Math.abs(x-xx+a.dir*29)<57&&b.bottom>414)hurt(s,17)
  }
 }
}
function drawWarden(s){
 const a=s.bird,p=a.img,ice=s.z===9
 if(ice)s.mark.lineStyle(2,0xc7eafa,.7).lineBetween(p.x,0,p.x,p.y-65)
 p.setTexture(ice?'weaver':'tide').setDisplaySize(ice?200:210,(ice?171:158)+5*Math.sin(a.age*5))
 if(a.hit>0)p.setTintFill(0xffedbb)
 else p.clearTint()
}
