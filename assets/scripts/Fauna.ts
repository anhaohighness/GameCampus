// Frames 0..33 belong to guardians, the field guide and the hero. Each
// creature sheet holds five species in stride, windup, strike and hurt rows.
export const sheets=[
 [
  [20,75,264,184],[310,53,247,206],[570,42,242,218],[848,91,232,168],[1122,44,244,216],
  [29,345,268,188],[312,303,229,227],[575,330,224,196],[843,385,237,141],[1118,337,247,187],
  [11,615,289,163],[306,578,248,188],[554,581,254,220],[809,612,291,176],[1107,566,278,232],
  [35,836,234,242],[324,856,217,188],[566,874,228,203],[831,866,226,208],[1124,846,249,227]
 ],[
  [25,57,242,199],[303,42,250,216],[583,37,224,230],[855,42,244,214],[1142,58,240,210],
  [34,358,228,172],[304,337,236,194],[598,344,199,187],[845,332,262,191],[1137,300,255,231],
  [0,622,289,175],[299,582,257,211],[557,591,270,206],[828,603,284,194],[1113,600,283,197],
  [32,876,247,195],[312,869,251,208],[588,850,211,223],[847,852,250,221],[1116,856,276,221]
 ]
]

export function facing(dx:number,previous=-1){
 return Math.abs(dx)<5?previous:dx>0?1:-1
}
const beats=[6,13,3,5,7,9,6,4,3,7]
export function animate(img,k,face,phase,t,x,y,width,height,angle=0){
 const row=phase==='hurt'?3:phase==='read'||phase==='mark'||phase==='chain'?1:
  phase==='counter'||phase==='strike'||phase==='follow'?2:Math.floor(t*beats[k])%2===0?-1:0
 const sheet=Math.floor(k/5),slot=row*5+k%5
 img.pose=row<0?16+k:34+sheet*20+slot
 let w=width,h=height
 if(row>=0){
  const [, ,rw,rh]=sheets[sheet][slot]
  const scale=Math.sqrt(width*height/(rw*rh))*(row===2?1.08:row===1?.95:1)
  w=rw*scale;h=rh*scale
 }
 // All sources face left. Grounded poses keep their feet on the same line.
 const airborne=[1,5,7,9].includes(k)
 img.setPosition(x,y+(airborne?0:(height-h)*.5)).setDisplaySize(w,h).setAngle(angle).setFlipX(face>0)
}
export function scatter(stage,img,sourceX,k=-1,reduced=false){
 const dir=Math.sign(img.x-sourceX)||(img.flipX?-1:1),x=img.x,y=img.y
 const ghost=stage.add.image(x,y,img.texture).setDepth(10).setFlipX(img.flipX).setDisplaySize(img.displayWidth,img.displayHeight)
 if(img.texture==='knights'){
  knightPose(ghost,k,5,img.flipX?1:-1,x,y+img.displayHeight/2-fauna[k][4]*1.5)
 }else if(k>=0)animate(ghost,k,img.flipX?1:-1,'hurt',0,x,y,fauna[k][5],fauna[k][6])
 ghost.setTint(0xffb69c).setAngle(dir*(reduced?0:16))
 stage.tweens.add({targets:ghost,x:x+dir*(reduced?0:56),y:y-(reduced?0:33),alpha:0,delay:65,duration:245,ease:true,onComplete:()=>ghost.destroy()})
 for(let i=0;i<(reduced?2:7);i++){
  const a=i*.46-1.68,dx=dir*Math.cos(a),dy=Math.sin(a),r=reduced?20:52+8*(i%3)
  const spark=stage.add.rectangle(x+dx*14,y+dy*14,18,4,i%2?0xffbf58:0xfff8d7).setDepth(11).setRotation(dir*a)
  stage.tweens.add({targets:spark,x:x+dx*r,y:y+dy*r,alpha:0,duration:175,onComplete:()=>spark.destroy()})
 }
}

// Ranks change the counterplay. Gold leaders accelerate allies, violet
// mutants retaliate on stagger, green scouts close their openings early.
export const rankTips={
 normal:['普通','Common','',''],
 swift:['迅捷','Scout','迅捷 · 先避开第一扑','Scout · Dodge early'],
 elite:['精英','Elite','精英 · 硬直短，打完就撤','Elite · Short stagger. Cut and retreat'],
 knight:['重甲','Knight','重甲 · 蓝盾挡快斩，蓄力或绕背','Knight · Charge or flank the blue guard'],
 mutant:['异化','Mutant','异化 · 受击后会反射飞弹','Mutant · Dodge the return shot'],
 lord:['领主','Leader','领主 · 打断它让同伴减速','Leader · Stagger to stop rally']
}
const ranks={
 normal:[1,0,1,0],elite:[2.5,2,1.06,0xff8e58],swift:[1.5,0,1.22,0x79ffb2],
 knight:[6,5,1,0x90e9ff],lord:[10,6,.93,0xffd05c],mutant:[4,3,1,0xcd88ff]
}
export function ranked(tier,speed,rank='normal'){
 const [life,extra,pace,badge]=ranks[rank]
 const base=grade(tier,speed,rank==='knight')
 const hp=Math.round((10+tier*4)*life)
 return {...base,rank,badge,hp,maxHp:hp,power:7+tier*3+extra,
  size:rank==='lord'?1.32:base.size,speed:base.speed*pace,baseSpeed:base.speed*pace}
}
function detects(k,d,dy){
 return d<([2,9].includes(k)?510:k===5?218:348)&&Math.abs(dy)<275
}
// Reserve the first tell in pack order only for an enemy already in range.
// A second attacker may start after the first 320 ms of the first warning.
export function coordinate(pack,center?:{x:number,y:number}){
 for(const m of pack){
  if(m.dead||m.gone)continue
  m.wait=false;m.rally=false;m.leading=false
  m.baseSpeed??=m.speed
  m.speed=m.baseSpeed
 }
 for(const m of pack){
  if(m.dead||m.gone)continue
  for(const n of pack){
   if(n===m||n.dead||n.gone||(n.px-m.px)**2+(n.py-m.py)**2>=470**2)continue
   if(n.rank==='lord'&&n.phase!=='hurt')m.rally=true
   if(n.leading||(['mark','read','chain'].includes(n.phase)&&n.span-n.timer<.32))m.wait=true
  }
  if(m.rally)m.speed*=1.13
  if(center&&!m.wait&&m.phase==='watch')
   m.leading=detects(m.kind,Math.hypot(m.px-center.x,m.py-center.y),center.y-m.py)
 }
}
export function grade(tier:number,speed:number,knight=false){
 const maxHp=(10+tier*4)*(knight?6:1)
 return {knight,maxHp,hp:maxHp,power:7+tier*3+(knight?5:0),speed:speed*(1+tier*.08),size:knight?1.5:1}
}

// Each knight has its own six complete drawings: guard, stride, windup,
// charge/slam, roll/stone magic and hurt. All source poses look left.
export const knightFrames=[
 [16,12,337,324],[379,18,336,318],[742,55,333,280],[1090,10,350,323],
 [41,377,287,304],[374,365,340,307],[726,350,338,343],[1095,350,342,337],
 [9,705,345,358],[358,742,365,320],[724,741,363,317],[1090,718,358,347]
]
export const knightBase=90
function knightPose(img,k,pose,face,x,y,angle=0){
 const i=(k===4?0:6)+pose
 const [, ,rw,rh]=knightFrames[i]
 const foot=y+fauna[k][4]*1.5
 const w=(k===4?[120,123,124,135,104,125]:[132,131,143,157,146,145])[pose],h=w*rh/rw
 img.pose=knightBase+i
 img.setPosition(x,foot-h/2).setDisplaySize(w,h).setAngle(angle).setFlipX(face>0)
}
function animateKnight(m,t,angle){
 const k=m.kind,phase=m.phase,u=1-Math.max(0,m.timer/m.span)
 let pose=Math.floor((t+m.i)*(phase==='return'?6:2.6))%2
 if(phase==='hurt')pose=5
 else if(phase==='mark'||phase==='read')pose=2
 else if(phase==='counter')pose=k===4?3:4
 else if(phase==='strike')pose=k===4?(u<.12?3:4):(u<.32?2:3)
 else if(phase==='chain')pose=k===4?2:4
 else if(phase==='follow')pose=k===4?3:4
 else if(phase==='rest')pose=0
 knightPose(m.img,k,pose,m.face,m.px,m.py,k===4&&pose===3?0:angle)
}
export function resetEnemy(m){
 m.hp=m.maxHp;m.touchLock=0;m.lastSwing=-1;m.wait=false
 Object.assign(m,{px:m.x,py:m.y,face:-1,phase:'watch',timer:0,span:1,bolts:[],wounded:false,move:'',usedSpecial:false,guardFlash:0})
 m.img.clearTint().setPosition(m.x,m.y).setAngle(0).setFlipX(false)
 if(m.knight)knightPose(m.img,m.kind,0,m.face,m.x,m.y)
 else m.img.pose=16+m.kind
 m.aura?.setPosition(m.x,m.y)
}
function enter(m,name,span){
 m.phase=name;m.timer=m.span=span/m.speed;m.sx=m.px;m.sy=m.py
}
export function braced(m){
 return !!m.knight&&['mark','read','chain'].includes(m.phase)
}
export function stagger(m,sourceX){
 m.move='';m.wounded=true;m.face=facing(sourceX-m.px,m.face)
 m.bolts=[]
 enter(m,'hurt',m.rank==='elite'?.23:.38)
 if(m.rank==='mutant')fire(m,m.face>0?-.5:Math.PI+.5,220)
}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const range=[151,206,405,204,236,277,283,185,238,438]
const spread=[[],[0],[-.24,.24],[],[-.62,-.25,.12],[-.19,.19],[0],[],[],[-.34,0,.34]]
function fire(m,v,velocity=364){
 m.bolts.push({x:m.px,y:m.py,vx:Math.cos(v)*velocity*m.speed,vy:Math.sin(v)*velocity*m.speed,life:1.45})
}

// The second tell gets one fresh aim. Crossing the monster after the
// tell starts cannot move the danger zone or reverse an outgoing shot.
function prepare(m,x,y){
 const k=m.kind
 if(Math.hypot(m.px-x,m.py-y)>range[k])return enter(m,'rest',.86)
 m.face=facing(x-m.px,m.face)
 m.aim=Math.atan2(y-m.py,Math.abs(x-m.px)<5?m.face*4:x-m.px)
 m.tip=k===8?x:m.px+m.face*range[k]
 enter(m,'chain',k===8?.68:.51)
}
function combo(m,g,a,x,y,bottom,damage){
 const warn=m.phase==='chain',k=m.kind,px=m.px,py=m.py
 const color=warn?0xff9669:fauna[k][7]
 g.lineStyle(warn?2:8,color,.9)
 if(k===7){
  const r=warn?185:185-155*a
  g.strokeCircle(px,py,r)
  if(!warn&&Math.abs(Math.hypot(x-px,y-py)-r)<21)damage()
 }else if(k===8){
  const h=warn?14:122*Math.sin(Math.PI*a),u=m.tip,v=m.l.y
  g.fillStyle(color,warn?.55:1).fillTriangle(u-36,v,u,v-h,u+36,v)
  if(!warn&&Math.abs(x-u)<33&&bottom>v-h&&y<v)damage()
 }else if(k===0||k===3){
  const reach=warn?1:Math.sin(Math.PI*a),tip=px+(m.tip-px)*reach
  const up=k===0?62*reach:0
  g.lineBetween(px,py,tip,py-up).strokeCircle(tip,py-up,warn?9:13)
  const q=clamp((x-px)/(m.tip-px),0,reach)
  if(!warn&&Math.hypot(x-px-q*(m.tip-px),y-py+(k===0?62*q:0))<27)damage()
 }else if(warn){
  for(const offset of spread[k]){
   const v=m.aim+offset
   g.lineBetween(px,py,px+Math.cos(v)*range[k],py+Math.sin(v)*range[k])
   if(a>=1)fire(m,v,k===1?518:k===6?251:340)
  }
 }
 if(a>=1)enter(m,warn?'follow':'rest',warn?(k===7?.65:.36):1.04)
}

// Sample distance, elevation and horizontal movement just once. Commit to the
// warning until recovery. An alternate move cannot repeat on the next turn.
const moves=['vault','sidestep','roots','lash','spines','snare','flare','vortex','fault','intercept']
const recovery=[1.08,.83,1.16,.95,1.24,.96,1.1,1,.99,.86]
export function selectMove(m,b){
 const k=m.kind,dx=b.center.x-m.px,dist=Math.abs(dx),above=m.py-b.center.y,v=b.velocity.x
 if(m.usedSpecial)return ''
 const react=[
  above>64&&dist<157,                       // amberhorn intercepts a jump
  dx*v<0&&Math.abs(v)>205&&dist<205,       // bee sidesteps an approach
  dist<102&&Math.abs(above)<104,            // bloom protects its roots
  dist>211&&Math.abs(above)<54,            // frog reaches a distant landing
  above>58&&dist<204,                      // brambleback fires into the air
  dist>142&&Math.abs(above)<150,           // spider traps a side approach
  above>55&&dist<260,                      // newt breathes up the slope
  dist>230,                                // jelly leaves a stationary vortex
  dist>246&&Math.abs(above)<90,            // stone guard fractures the path
  Math.abs(v)>215&&dist>180                // owl leads a moving target
 ]
 return react[k]?moves[k]:''
}
function telegraph(m,b,move){
 m.move=move
 m.usedSpecial=true
 const x=b.center.x,y=b.center.y,k=m.kind
 m.tx=x;m.ty=y
 if(k===0){m.tx=clamp(x,m.l.x+28,m.l.x+m.l.w-28);m.ty=m.py}
 if(k===1){m.tx=clamp(m.px-m.face*87,48,m.x+100);m.ty=Math.max(80,m.py-54)}
 if(k===3){m.tx=m.px+324*m.face;m.ty=m.py}
 if(k===6){m.tx=m.px+203*m.face;m.ty=m.py-154}
 if(k===9){m.tx=clamp(x+clamp(b.velocity.x*.32,-117,117),m.px-505,m.px+505)}
 m.aim=Math.atan2(m.ty-m.py,m.tx-m.px)
 m.rays=k===4?[-.92,-.46,0].map(q=>-Math.PI/2+(.34+q)*m.face):
  k===5?[-.21,.21].map(q=>m.aim+q):k===9?[m.aim,m.aim+.26*m.face]:[]
 if(k===1)m.rays=[Math.atan2(y-m.ty,x-m.tx)]
 m.fired=0;m.connected=false
 enter(m,'read',.82)
 m.span=m.timer=Math.max(.55,m.span)
}
function special(m,b,g,a,damage){
 const warn=m.phase==='read',k=m.kind,dir=m.face,wave=Math.sin(a*Math.PI)
 const {x,y}=b.center,ox=m.x0,oy=m.y0,base=m.l.y
 const c=warn?0xff9965:fauna[k][7]
 let angle=dir*(warn?-15*a:17*wave)
 const hit=()=>{if(!warn&&!m.connected){m.connected=true;damage()}}
 const line=(x,y,u,v,width=3)=>g.lineStyle(width,c,warn?.8:.95).lineBetween(x,y,u,v)
 const flash=(u,v,r)=>g.lineStyle(2,c,.9).strokeCircle(u,v,r)
 // The tells and hit checks share the same locked endpoints.
 if(k===0){
  let u=ox,v=oy
  if(warn)for(let i=1;i<=14;i++){
   const t=i/14,nx=ox+(m.tx-ox)*t,ny=oy-131*Math.sin(t*Math.PI)
   line(u,v,nx,ny,2);u=nx;v=ny
  }
  else{
   m.px=ox+(m.tx-ox)*a;m.py=oy-131*wave
   angle=dir*(a-.5)*74
   line(m.px-dir*30,m.py+21,m.px+dir*23,m.py-24,6)
   if(Math.hypot(x-m.px,y-m.py)<49)hit()
  }
 }else if(k===2||k===8){
  const n=k===2?1:3
  for(let i=0;i<n;i++){
   const edge=dir>0?m.l.x+m.l.w-ox:ox-m.l.x
   const step=Math.min(105,edge/3.5)
   const px=k===2?ox:ox+dir*step*(1+i),r=k===2?107:Math.min(48,step*.5)
   const t=k===2?a:a*2-i*.5
   if(t>1&&!warn)continue
   if(warn||t<0){
    g.fillStyle(c,.18).fillEllipse(px,base-5,r*2,20)
    line(px-r,base-7,px+r,base-7)
    for(let j=-1;j<=1;j++)line(px+j*r*.67,base-20,px+j*r*.67,base-7)
   }else{
    const height=(k===2?84:73)*Math.sin(t*Math.PI)
    for(let j=-2;j<=2;j++){
     const u=px+j*r*.39
     g.fillStyle(c,.82).fillTriangle(u-r*.21,base,u+dir*6,base-height,u+r*.21,base)
     line(u,base-2,u,base-height*.78,2)
    }
    if(Math.abs(x-px)<r&&b.bottom>base-height&&y<base)hit()
   }
  }
  angle=dir*(warn?-19*a:25*wave)
 }else if(k===3||k===6){
  const u=warn?1:Math.min(1,wave*1.55),vx=(m.tx-ox)*u,vy=(m.ty-oy)*u
  const r=k===3?23:32
  line(ox,oy,ox+vx,oy+vy,warn?2:k===3?8:29)
  flash(ox+vx,oy+vy,warn?15:10)
  if(!warn){
   g.lineStyle(3,0xffed9e).lineBetween(ox,oy,ox+vx,oy+vy)
   const q=clamp(((x-ox)*vx+(y-oy)*vy)/Math.max(1,vx*vx+vy*vy),0,1)
   if(Math.hypot(x-ox-q*vx,y-oy-q*vy)<r)hit()
  }
  angle=dir*(k===3?6:-28)*u
 }else if(k===7){
  const radius=warn?90:90*(1-a)
  flash(m.tx,m.ty,radius)
  for(let i=0;i<6;i++){
   const v=i*Math.PI/3+a*4
   g.fillStyle(c).fillCircle(m.tx+radius*Math.cos(v),m.ty+radius*Math.sin(v),warn?3:7)
  }
  if(Math.abs(Math.hypot(x-m.tx,y-m.ty)-radius)<19)hit()
  m.py=oy-(warn?18*a:18+wave*21)
 }else{
  if(k===1){
   const t=warn?a*a:1
   m.px=ox+(m.tx-ox)*t;m.py=oy+(m.ty-oy)*t
   angle=-dir*(warn?31:13)*wave
  }
  const px=k===1?m.tx:ox,py=k===1?m.ty:oy
  for(let j=m.fired;j<m.rays.length;j++){
   const v=m.rays[j],r=k===9?490:260
   line(px,py,px+Math.cos(v)*r,py+Math.sin(v)*r,2)
   if(!warn&&a>=j*.28){fire(m,v,k===1?452:k===9?406:337);m.fired++}
  }
 }
 if(a>=1){
  if(warn)enter(m,'counter',[.56,.35,.54,.45,.58,.52,.83,.84,1.12,.66][k])
  else{m.move='';enter(m,'rest',recovery[k])}
 }
 return angle
}

export const fauna=[
 ['金角甲','Amberhorn','跳到头顶会被挑起，诱它扑空再快斩。','Baits high jumps with a vault. Strike after landing.',32,88,64,0xffbc4d],
 ['紫针蜂','Violet Sting','迎面跑近会引它后撤射针，见红线换向。','It retreats and stings a rushing target. Reverse after lock.',141,77,77,0xb489ff],
 ['焰盏花','Ember Bloom','贴近会冒出根刺，跳过后再近身。','The roots erupt at close range. Jump, then cut.',41,86,81,0xff7559],
 ['翡翠蛙','Jade Frog','远处先吐长舌，贴近则起跳追击。','Jump its long tongue at range. Dodge the leap up close.',31,88,62,0x57f4ad],
 ['棘背兽','Brambleback','对空撒刺，贴地绕背。蓝盾挡正面快斩。','Stay low against spines. Flank the blue guard.',38,82,76,0xff9b45],
 ['垂霜蛛','Rime Spider','侧面接近会引出双丝，留在两线之间。','Approach from the side, then slip between the two silk lines.',166,92,77,0x98deff],
 ['炽尾螈','Cinder Newt','见你跃起会仰头喷火，回到地面避开。','It angles fire at jumpers. Drop below the jet.',38,91,77,0xff7442],
 ['风灯水母','Gale Bell','隔远锁定风眼，快离开收缩的风环。','At range the ring closes on your last position. Move out.',134,68,81,0x7ed8ff],
 ['岩卫','Stone Guard','隔远连震三次，朝震波来路跳。蓝盾可绕背。','Vault the three distant ruptures. Flank its blue guard.',42,106,83,0xd7bd8c],
 ['望月枭','Moon Owl','会预判奔跑方向，见羽线后急停或折返。','Leads a running target. Brake or reverse after the lines appear.',152,98,82,0xc4acff]
] as const

export function stepEnemy(m,b,g,t,dt,damage,blocked?:(p:any)=>boolean){
  const {kind:k,speed,l}=m,f=fauna[k],{x,y}=b.center,d=Math.hypot(m.px-x,m.py-y)
  const phase=(name,span)=>enter(m,name,span)
  m.touchLock=Math.max(0,(m.touchLock||0)-dt)
  m.timer-=dt
  const a=1-clamp(m.timer/m.span,0,1),wave=Math.sin(Math.PI*a)
  let angle=0,squash=0,contact=false
  if(m.phase==='watch'){
   m.face=facing(x-m.px,m.face)
   m.py=m.y+(f[4]>100?14*Math.sin(t*3+m.i):0)
   squash=.03*Math.sin(t*4+m.i)
   if(!m.wait&&detects(k,d,y-m.py)){
    const move=selectMove(m,b)
    if(move){
     m.x0=m.px;m.y0=m.py
     telegraph(m,b,move)
    }else{
    m.usedSpecial=false
     m.tx=clamp(x+b.velocity.x*.15,m.x-360,m.x+360);m.ty=clamp(y,90,l.y-25)
     if([0,4,6].includes(k)){m.tx=m.x+m.face*Math.min(270,l.w*.36);m.ty=m.y}
     if(k===3){m.tx=clamp(m.tx,l.x+35,l.x+l.w-35);m.ty=m.y}
     if(k===5||k===8){m.tx=m.x;m.ty=l.y-32}
     if([1,2,3,9].includes(k)&&Math.abs(x-m.px)>5&&(m.tx-m.px)*m.face<0)m.tx=x
     if(m.tx!==m.px)m.face=Math.sign(m.tx-m.px)
     phase('mark',k===4?.77:.62)
    }
   }
  }else if(m.phase==='read'||m.phase==='counter'){
   const windup=m.phase==='read'
   angle=special(m,b,g,a,damage)
   squash=windup?.21*a:-.1*wave
   if(windup){
    const cy=m.py-f[6]*(m.size||1)*.54-14
    g.lineStyle(3,0xffdc91).lineBetween(m.px,cy-9,m.px,cy)
    g.fillStyle(0xffdc91).fillCircle(m.px,cy+6,2.5)
   }
  }else if(m.phase==='mark'){
   squash=.2*a
   g.lineStyle(2,0xff8659,.87)
   if(k===7)g.strokeCircle(m.px,m.py,45+118*a)
   else if(k===8)g.lineBetween(m.x-197,l.y-6,m.x+197,l.y-6)
   else if(k===3){
    let px=m.px,py=m.py
    for(let j=1;j<=12;j++){
     const q=j/12,u=m.px+(m.tx-m.px)*q,v=m.py-138*Math.sin(q*Math.PI)
     g.lineBetween(px,py,u,v);px=u;py=v
    }
   }else g.lineBetween(m.px,m.py,m.tx,m.ty).strokeCircle(m.tx,m.ty,24-12*a)
   if(a>=1){
    phase('strike',[.4,.49,.18,.62,.95,.36,.74,.86,.92,.52][k])
    if(k===2||k===9)fire(m,Math.atan2(m.ty-m.py,m.tx-m.px))
    m.second=false
   }
  }else if(m.phase==='strike'){
   if(k===6){
    const tip=m.x+(m.tx-m.x)*Math.min(1,wave*2)
    g.lineStyle(24,0xff4624,.74).lineBetween(m.x,m.y,tip,m.y).lineStyle(8,0xffdd75).lineBetween(m.x,m.y,tip,m.y)
    if((x-m.x)*(x-tip)<=0&&Math.abs(y-m.y)<36)damage()
   }else if(k===7){
    const radius=34+195*a
    g.lineStyle(8,0x78e3ff,1-a*.6).strokeCircle(m.px,m.py,radius)
    if(Math.abs(d-radius)<22)damage()
   }else if(k===8){
    m.py=m.y-(a<.35?82*Math.sin(a*Math.PI/.35):0)
    if(a>=.35)for(const dir of [-1,1]){
     const cx=m.x+dir*(a-.35)*362
     g.fillStyle(0xffaf69).fillTriangle(cx-19,l.y,cx,l.y-42,cx+19,l.y)
     if(Math.abs(cx-x)<31&&Math.abs(b.bottom-l.y)<45)damage()
    }
   }else if(k===2||k===9){
    if(k===9&&!m.second&&a>.66){fire(m,Math.atan2(m.ty-m.py,m.tx-m.px));m.second=true}
    angle=wave*m.face*18
   }else{
    const u=k===4?wave:k===1||k===5?a*a:a
    m.px=m.sx+(m.tx-m.sx)*u;m.py=m.sy+(m.ty-m.sy)*u-(k===3?138*wave:0)
    angle=k===4?720*u*Math.sign(m.tx-m.sx):k===1?m.face*wave*38:0
    if(k===4)m.face=Math.sign(m.tx-m.sx)*(a>.5?-1:1)
    contact=true
   }
   if(a>=1){contact=false;prepare(m,x,y)}
  }else if(m.phase==='chain'||m.phase==='follow'){
   combo(m,g,a,x,y,b.bottom,damage)
   angle=m.face*(m.phase==='chain'?-9:13)*wave
  }else if(m.phase==='hurt'){
   const u=Math.max(0,(a-.16)/.84)
   m.px=m.sx-m.face*31*u;m.py=m.sy-17*Math.sin(Math.PI*u)
   angle=-m.face*16*wave
   if(a>=1)phase('return',.46)
  }else if(m.phase==='rest'){
   m.face=facing(x-m.px,m.face)
   squash=.08+.05*wave
   angle=m.face*9*wave
   if(m.timer>.18){
    const u=m.px,v=m.py-f[6]*(m.size||1)*.55-10
    g.lineStyle(2,0xffdf80,.95).lineBetween(u-7,v-4,u,v+3).lineBetween(u,v+3,u+7,v-4)
   }
   if(a>=1)phase('return',.58)
  }else{
   m.face=facing(Math.abs(m.x-m.sx)<5?x-m.px:m.x-m.sx,m.face)
   const u=a*a*(3-2*a)
   m.px=m.sx+(m.x-m.sx)*u;m.py=m.sy+(m.y-m.sy)*u
   if(a>=1)phase('watch',1)
  }
  for(const p of m.bolts){
   p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt
   if(blocked?.(p)){p.life=0;continue}
   const dx=p.vx*.045,dy=p.vy*.045
   g.lineStyle(5,f[7],.68).lineBetween(p.x,p.y,p.x-dx,p.y-dy)
   if(k===9||k===1||k===4){
    g.fillStyle(f[7]).fillTriangle(p.x+dx*.68,p.y+dy*.68,p.x-dx-dy*.46,p.y-dy+dx*.46,p.x-dx+dy*.46,p.y-dy-dx*.46)
   }else g.fillStyle(f[7]).fillCircle(p.x,p.y,12)
   g.fillStyle(0xffeda7).fillCircle(p.x,p.y,6)
   if(Math.hypot(p.x-x,p.y-y)<31){damage();p.life=0}
  }
  m.bolts=m.bolts.filter(p=>p.life>0)
  if(k===5)g.lineStyle(2,0xbbecff,.64).lineBetween(m.x,0,m.px,m.py)
  if(m.knight){
   animateKnight(m,t,angle)
   m.guardFlash=Math.max(0,m.guardFlash-dt)
   if(braced(m)){
    const u=m.px+m.face*54,v=m.py,r=m.guardFlash>0?8:4
    g.lineStyle(r,m.guardFlash>0?0xffffff:0x90e9ff,.95).lineBetween(u,v-33,u+10*m.face,v).lineBetween(u+10*m.face,v,u,v+33)
   }
  }
  else animate(m.img,k,m.face,m.phase,t+m.i,m.px,m.py+squash*f[6]/2,f[5]*(m.size||1)*(1+squash*.5),f[6]*(m.size||1)*(1-squash),angle)
  if(m.badge||m.rally){
   const v=m.img.y-m.img.displayHeight/2-28
   const n=m.rank==='lord'?3:m.rally?2:1
   for(let i=0;i<n;i++){
    const u=m.px+(i-(n-1)/2)*13
    g.fillStyle(0x0b1325,.93).fillCircle(u,v,8)
    g.fillStyle(m.rally?0xffd05c:m.badge).fillTriangle(u-6,v+3,u,v-5,u+6,v+3)
   }
  }
  if(m.hp<m.maxHp||m.knight){
   const y=m.img.y-m.img.displayHeight/2-13
   for(let i=0;i<6;i++)g.fillStyle(i<m.hp/m.maxHp*6?0xffc560:0x344971).fillCircle(m.px-20+i*8,y,3)
  }
  m.img.setTint(m.phase==='hurt'&&a<.44?0xff9981:0xffffff)
  m.aura?.setPosition(m.px,m.py).setAlpha(m.phase==='read'||m.phase==='mark'||m.phase==='chain'?.88:.36)
  return contact
}
