// Preview stages have explicit source IDs. Each row is x, collision width, top, function, timing.
const previewStages={
 0:{id:'C1-01',rooms:[0,1380,2160,3420],steps:[
  [0,530,472],[650,370,410],[1130,390,495,'lamp'],
  [1660,239,396],[1410,175,287],[1660,285,179,'feather'],
  [2070,296,239],[2510,380,353,'lamp'],[3010,452,455],
  [3630,332,269],[4110,245,369],[4480,311,440],[4910,470,474,'end']
 ],safety:[[395,449,585],[1300,705,533],[3330,653,560],[3150,199,483]]},
 1:{id:'C1-02',rooms:[0,1480,2850,4700],steps:[
  [0,420,380],[420,924,535],[1460,440,442,'lamp'],[2025,343,355],
  [2933,407,450],[3440,230,333],[3840,190,233],[4180,280,337],
  [4590,420,430,'lamp'],[5130,280,389],[5520,194,322],[5840,249,428],[6235,447,463,'end']
 ],safety:[[2640,460,565],[3430,411,551],[3960,481,517]],anchors:[[0,241,129,false],[3,241,132,true]],notes:[9,10,11]},
 2:{id:'C1-03',rooms:[0,2290,5630],steps:[
  [0,1280,477,'bat'],[1280,471,477],[1860,510,418,'lamp'],
  [2490,220,336,'break',1.85],[2860,326,424,'flip',1.6],[3290,780,506,'bat'],
  [4160,340,416,'lamp'],[4620,331,344],[5070,198,255,'break',1.35],
  [5400,253,331],[5770,507,437,'lamp'],[6380,418,472,'end']
 ],safety:[[2390,690,546]],anchors:[[7,177,108,false]]},
 3:{id:'rain-relay',rooms:[0,1890,2730],steps:[
  [0,376,510,'lamp'],[376,410,510,'beacon'],[1876,420,330,'lamp'],
  [2420,185,408,'flip',1.65],[2740,370,489,'lamp'],[3110,791,489,'beacon'],
  [4010,430,420,'end']
 ],safety:[[1716,465,512]],lights:[[1,2,0],[5,0,1]]},
 7:{id:'ice-relay',rooms:[0,1550,3580],steps:[
  [0,510,470],[610,237,375,'phase',0],[979,301,459,'phase',-1.12],
  [1400,416,510,'lamp'],[1816,414,510,'beacon'],[3838,405,356,'lamp'],
  [4386,470,439,'end']
 ],safety:[[3680,463,536]],lights:[[4,3,0]]},
 12:{id:'moon-relay',rooms:[0,1550,3230],steps:[
  [0,355,510,'lamp'],[355,790,510,'beacon'],[1145,415,510,'lamp'],[1560,389,510],
  [3039,340,330,'lamp'],[3470,190,250,'break',1.15],[3820,277,368,'flip',1.1],[4240,484,466,'end']
 ],safety:[[2879,520,527]],lights:[[1,0,2],[3,2,0,true]]}
}
const arenaIDs={2:'C1-03',6:'tide-duel',9:'frost-duel',13:'moon-duel'}
const previewOrder=profile==='phase1'?[0,1,2]:[3,7,12,2,6,9,13]
const revision=campaign?'homeward-2':'bough-1'
function previewRoute(z,arena){
 const id=campaign?idFor(z):null,region=campaign?storyBook[id][1]:regionOf(z,0)
 const theme=regions[region],plan=campaign?campaignPlan(z):previewStages[z]
 const moon=z===guardian&&(!campaign||data.duel)
 let c
 if(arena||moon)c=arena?prologue():woodMap(z)
 else{
  const path=plan.steps.map(([x,w,y,kind,time],i)=>({i,x,w,y,kind,time,
   gap:i?x-plan.steps[i-1][0]-plan.steps[i-1][1]:0,tag:['lamp','bat','end'].includes(kind)?kind:undefined}))
  const safety=(plan.safety||[]).map(([x,w,y])=>({x,w,y,extra:true}))
  c={path,ledges:[...path,...safety],width:path.at(-1).x+path.at(-1).w}
 }
 c.stageID=campaign?id:arena||moon?arenaIDs[z]:plan.id
 c.plan=arena||moon?{}:plan
 c.moon=moon
 if(campaign){c.tier=storyBook[id][2];c.wind=c.plan.wind||[]}
 c.theme={...theme,music:region%2}
 return Object.assign(c,{region,hue:0xffffff,bg:['bg_autumn_panorama','bg_rain_panorama','bg_frost_panorama','bg_moon_panorama'][region],rooms:[],orbs:[],choirs:[],hints:[],name:woodTitle(z)})
}
function previewSelect(cancel){
 if(campaign)return campaignMap(cancel)
 const cards=previewOrder.map(z=>{
  const duel=z===6||z===9
  const name=duel?wardens[z][en?1:0]:woodTitle(z)
  const lock=profile==='phase1'&&z>data.reach
  return '<button class="place" data-map="'+z+'" '+(lock?'disabled':'')+'><i>'+
   (profile==='phase1'?'1 · 0'+(z+1):duel||z===guardian?'♛':'✧')+'</i>'+name+'</button>'
 }).join('')
 dialog(profileTitle(),'<span class="atlas">'+cards+'</span>',[[tr('返回','Return'),cancel]],
  profile==='phase1'?tr('第一章 · 月照林　/　前三关','Moonlit Wood   /   Three trails'):tr('独立挑战　·　已解锁轻羽','Challenges   ·   Feather granted'),cancel)
 if(profile==='relay'){
  const card=document.createElement('button')
  card.id='folio';card.className='place cleared';card.textContent=tr('✦　守卫图鉴','✦   Guardians')
  card.onclick=()=>folio(0,()=>previewSelect(cancel))
  document.querySelector('.atlas').appendChild(card)
 }
 document.querySelectorAll('[data-map]').forEach(b=>b.onclick=()=>previewStart(+b.dataset.map))
}
function profileTitle(){if(campaign)return tr('星归','Homeward')
 return profile==='phase1'?tr('月照林 · 样章','Moonlit Wood'):tr('灯与丝 · 机关试炼','Light and Thread')}
function previewStart(z,cp=0,duel=false){
 if(campaign)return enterStory(idFor(z),cp,duel)
 data.zone=z
 if(profile==='relay')data.feather=true
 launch(0,cp,true,duel||z===6||z===9)
}
function previewEnd(s){
 if(campaign)return campaignEnd(s)
 const next=profile==='phase1'?[1,2,null][s.z]:({3:7,7:12})[s.z]
 data.active=-1;data.checkpoint=0;data.duel=false
 data.reach=Math.max(data.reach,s.z+1)
 if(next!=null){data.zone=next;data.active=0}
 else data.finished=true
 save();tune(0)
 const back=()=>previewSelect(toHome)
 dialog(next==null?tr('星火长明','A Light Endures'):woodTitle(s.z),woods[s.z][en?6:5],
  [...(next!=null?[[tr('前往　','To   ')+woodTitle(next),()=>previewStart(next)]]:[]),
  [tr('选择关卡','Choose Trail'),back],[tr('返回主界面','Main Menu'),toHome]],
  profileTitle()+'   ·   '+timeLabel(s.elapsed),toHome)
}
function restorePreview(){
 if(campaign)return campaignRestore()
 const z=data.zone
 const stale=data.revision!==revision
 if(!previewOrder.includes(z)){data.active=-1;data.zone=previewOrder[0];data.checkpoint=0}
 if(data.active!==0)data.active=-1
 if(stale||data.checkpoint&&previewStages[z]?.steps[data.checkpoint]?.[3]!=='lamp'){
  data.notice=data.active===0;data.duel=false;data.checkpoint=0
 }
 data.revision=revision
}
function logPreview(s,event,fields={}){
 if(!preview||campaign||!s?.c)return
 const key=saveKey+'-events'
 try{
  const records=JSON.parse(localStorage.getItem(key)||'[]')
  records.push({session_id:previewSession,build_commit:sourceCommit,profile,route_revision:revision,
   input_mode:touch?'touch':'keyboard',stage_id:s.c.stageID,room_id:s.roomID,elapsed_ms:Math.round(s.elapsed),event,...fields})
  localStorage.setItem(key,JSON.stringify(records.slice(-1000)))
 }catch{}
}
const previewSession=Math.random().toString(36).slice(2)
function exportPreview(){
 const blob=new Blob([localStorage.getItem(saveKey+'-events')||'[]'],{type:'application/json'})
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob);link.download=profile+'-events.json';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function previewRoom(s){
 const x=s.b.center.x
 const idx=s.trial?s.trialWon?4:3:(s.c.plan.rooms||[0]).findLastIndex(v=>v<=x)
 const room=(s.c.stageID.startsWith('C1-')?'G1-'+s.c.stageID.slice(3):s.c.stageID)+'-'+String.fromCharCode(65+idx)
 if(room===s.roomID)return
 if(s.roomID)logPreview(s,'room_exit',{result:'move'})
 s.roomID=room;logPreview(s,'room_enter')
}
function hintFor(s){
 if(campaign&&!s.trial&&s.c.plan.cues)return (s.lastCue||s.c.plan.cues[0])[en?2:1]
 if(s.trial)return s.z===2?tr('红线锁定后躲开，等它低头再蓄力','Dodge the red line. Charge when it bows.'):woodHelp(s.z)
 const key=touch?tr('星环','Ring'):'E'
 switch(s.z){
  case 0:return data.feather?tr('轻羽已醒 · 在空中再跳一次','Jump again in the air.'):tr('先往右跳，再向左上方折返取轻羽','Leap right, then climb back left to the feather.')
  case 1:return tr('按住 ','Hold ')+key+tr('，荡至青光时松手',' and release on blue.')
  case 2:if(campaign)return tr(touch?'按住扇刃，摇杆瞄准，金色时松开':'按住 F，WASD 八向瞄准，变金后松开',touch?'Hold Blade. Aim with the stick and release on gold.':'Hold F. Aim with WASD. Release on gold.')
   return tr('面向刺蝠，按住 ','Face the bat. Hold ')+pulseKey()+tr(' 至金色再松开',' until gold, then release.')
  case 7:return tr('看台沿的光带，熄灭前离开冰面','Leave the ice before its light runs out.')
  case 13:return woodHelp(s.z)
  default:return pulseKey()+tr(' 轻点燃灯，长按蓄力。金灯自动存档。',' · Tap to light, hold to strike. Gold saves.')
 }
}
// Light the hanging wick on firm ground. Rings are armed in crossing order.
function initTrail(s,ring){
 const {path,plan}=s.c
 s.wicks=[];s.shifts=[];s.walls=new Map()
 if(s.trial)return
 if(plan.notes){
  const bells=plan.notes.map(i=>path[i])
  s.c.choirs.push({bells,code:'123',end:bells[2].x+bells[2].w+45,optional:true})
 }
 if(s.z)setupWood(s)
 for(const anchor of plan.anchors||[])ring(...anchor)
 for(const l of path){
  const x=l.x+l.w/2
  if(l.kind==='break')s.fragile.push({l,limit:l.time,phase:'solid',clock:0})
  if(['flip','phase'].includes(l.kind))s.shifts.push({l,scale:l.land.scaleY})
  if(l.kind==='feather'){
   s.plume={l,img:s.add.image(x,l.y-65,'gem').setDepth(7).setDisplaySize(39,62),
    aura:glow(s,x,l.y-65,162,0xffcf53,.9).setDepth(6)}
  }
 }
 for(const [i,count,foes,automatic] of plan.lights||[]){
  const l=path[i],x=l.x+Math.min(199,l.w/2),y=l.y-175
  const w={i,l,x,y,count,foes,automatic,edge:l.x+l.w-26,guards:[],rings:[]}
  if(!automatic){
   w.pic=s.add.image(x,y,'lamp').setDepth(6).setDisplaySize(79,108)
   w.aura=glow(s,x,y-13,188,0xffa92f,.9).setDepth(7)
  }
  s.wicks.push(w)
  for(let n=0;n<count;n++){
   ring(i,[248,766,1284][n],[192,104,145][n])
   const a=s.rings.at(-1);a.wick=w;a.slot=n;w.rings.push(a)
  }
 }
}
function rewindTrail(s){
 if(campaign)rewindCampaign(s)
 for(const m of s.shifts){m.age=0;m.hit=false;m.l.floor.body.enable=true;m.l.land.setScale(m.l.land.scaleX,m.scale).setAlpha(1)}
 for(const w of s.wicks){
  for(const o of w.guards){o.img.destroy();o.aura.destroy()}
  s.objects=s.objects.filter(o=>o.wick!==w)
  w.guards=[];w.spawn=0;w.pending=0;w.wave=0;w.lit=w.clear=w.i<s.cp
  for(const a of w.rings)a.lit=w.clear
 }
 if(s.trial||s.stag)tune(s.stag?2:s.c.theme.music)
 s.roomID=null;previewRoom(s)
}
function litTarget(s){
 return s.wicks?.find(w=>!w.automatic&&!w.lit&&onLedge(s,w.l)&&Math.abs(w.x-s.b.center.x)<114)
}
function readyRing(a){return !a.wick||a.wick.clear&&(a.slot===0||a.wick.rings[a.slot-1].lit)}
function hangingLight(s,w,dt,t){
 const b=s.b,g=s.ink,{x,y,l}=w
 if(w.i<s.cp)return
 if(!w.lit&&(w.automatic?s.wicks[0].clear:s.useDevice&&litTarget(s)===w)){
  w.lit=true;w.pending=w.foes;w.timer=.95;bell()
  burst(s,x,y,19,0xffd176)
 }
 if(w.pic){
  w.pic.setTint(w.lit?0xfffbcd:0x526288)
  w.aura.setAlpha(w.lit?.95:.27+.17*Math.sin(t*5))
  g.lineStyle(1.6,0xf9ce86,.78).lineBetween(x,0,x,y-53)
  for(let k=0;k<3;k++)g.fillStyle(0xffde85,.92).fillCircle(x,y-87-k*11,k===1?4:2)
  if(!w.lit)for(let k=0;k<10;k++){
   const u=(k/10+t*.45)%1
   g.fillStyle(0xffd376,Math.sin(u*Math.PI)).fillCircle(x+u*(w.edge-x),y-Math.sin(u*Math.PI)*34,2.3)
  }
  g.lineStyle(2.5,w.lit?0x7afdec:0xffd778,.95).strokeCircle(x,y-9,54)
  if(!w.lit){
   const dx=x+Math.cos(t*2)*54,dy=y-9+Math.sin(t*2)*54
   g.fillStyle(0xffe09a,1).fillCircle(dx,dy,5)
  }
 }
 if(w.lit&&w.pending&&!w.guards.some(o=>!o.gone)){
  if(!w.spawn)w.spawn=b.center.x<l.x+l.w*.55?l.x+l.w-145:l.x+104
  g.lineStyle(3,0xff8774,1).strokeCircle(w.spawn,l.y-95,24+32*w.timer)
  g.fillStyle(0xff7866,.17).fillCircle(w.spawn,l.y-95,54)
  if((w.timer-=dt)<=0){
   const x=w.spawn
   const o={l,tag:'bat',wick:w,x,y:l.y,state:'wait',timer:0,
    img:s.add.image(x,l.y-99,'bat').setDisplaySize(105,67).setDepth(8),
    aura:glow(s,x,l.y-99,102,0xff276f,.5).setDepth(5)}
   w.guards.push(o);s.objects.push(o);w.pending--;w.timer=.96;w.spawn=0
  }
 }
 const open=w.lit&&!w.pending&&w.guards.every(o=>o.gone)
 if(open&&!w.clear){
  w.clear=true;burst(s,w.edge,l.y-78,22,0x82fce0)
  s.tip(w.count?tr('环已显形 · 见青松手，再按住接下一环','Release on blue. Hold again for the next ring.'):tr('灯阵解开 · 通路已开','The ward falls. Cross now.'),2200)
 }
 if(!open&&!w.automatic){
  const prompt=w.lit?tr('击败守灯者','Defeat the guard'):pulseKey()+tr(' · 点灯',' · Ignite')
  sealArt(s,w.edge,prompt)
  if(b.center.x>w.edge-17&&b.center.x<w.edge+92){
   const vy=b.velocity.y;b.reset(w.edge-18,b.center.y);b.setVelocity(0,vy)
  }
  if(!w.lit&&Math.abs(b.center.x-x)<130)advise(s,prompt+(w.foes?tr('将惊醒守卫',' to summon guards'):tr('唤出星环',' to reveal rings')))
 }
}
function sealArt(s,x,msg){
 const g=s.ink
 if(Math.abs(x-s.b.center.x)>1160)return
 g.fillStyle(0x210e2b,.68).fillRect(x-19,0,38,720)
 for(const k of [-1,1]){
  g.lineStyle(6,0xf35b72,.45).lineBetween(x+k*18,0,x+k*18,720)
  g.lineStyle(2,0xffcd96,.96).lineBetween(x+k*15,0,x+k*15,720)
  for(let h=0;h<750;h+=72){
   for(let j=0;j<12;j++){
    const u=j/12,at=v=>x+k*15*Math.cos(v*Math.PI*2)
    g.lineStyle(2,0xff987f,.9).lineBetween(at(u),h+j*6,at(u+1/12),h+j*6+6)
   }
   g.fillStyle(0xffc486,.87).fillTriangle(x+k*17,h+17,x+k*17,h+30,x+k*27,h+10)
   g.fillStyle(0xffbd71,.96).fillCircle(x,h+18,3).fillCircle(x,h+54,3)
  }
 }
 const y=286
 g.fillStyle(0x401735,1).fillCircle(x,y,31).lineStyle(3,0xffcf8c,1).strokeCircle(x,y,30)
 g.lineStyle(4,0xffdb9b).strokeCircle(x,y-6,9).fillStyle(0xffdb9b).fillRoundedRect(x-13,y-3,26,18,4)
 g.fillStyle(0x42152d).fillCircle(x,y+4,3).fillRect(x-1,y+4,2,7)
 if(!s.walls.has(x))s.walls.set(x,s.add.text(x,234,'',{font:'bold 17px Georgia, "Microsoft YaHei"',padding:{x:11,y:6},backgroundColor:'#33142cef',color:'#ffe3ae'}).setOrigin(.5).setDepth(14))
 s.walls.get(x).setText(msg).setVisible(true)
}
function shiftTile(s,m,dt){
 const {l}=m,flip=l.kind==='flip',x=l.x+l.w/2,y=l.y
 if(flip&&!m.hit&&onLedge(s,l)){
  m.hit=true;m.age=0;fx(382,185,.22)
  s.tip(tr('铜轴松动 · 翻面前离开','The hinge turns. Jump before it folds.'),1150)
 }
 m.age+=dt
 const clock=flip?m.hit?m.age:0:(m.age+l.time+3.65)%3.65,limit=flip?l.time:2.42
 const u=clock-limit,off=u>=0,remaining=clamp(-u/limit,0,1)
 const k=off?clamp((u-1)/.23,0,1):clamp(-u/.22,0,1)
 if(flip&&u>=1.23){m.hit=false;m.age=0}
 l.floor.body.enable=!off
 const g=s.ink,col=off?0x9acfee:remaining<.27?0xff6667:flip?0xffc269:0x70eeff
 l.land.setAlpha(off?.11+.54*k:flip?1:.36+.64*k)
 if(flip){
  const face=off?-Math.sin(Math.min(1,u/.22)*Math.PI/2)+2*k:Math.sin(k*Math.PI/2)
  l.land.scaleY=m.scale*face
  l.land.setTint(off?0x9ebbff:l.tint)
  if(off)l.land.setAlpha(.32+.55*k)
 }
 if(Math.abs(s.b.center.x-x)>1100)return
 g.fillStyle(0x061d34,.9).fillRoundedRect(l.x,y-7,l.w,13,6)
 g.lineStyle(2,col,.72).strokeRoundedRect(l.x,y-7,l.w,13,6)
 g.fillStyle(col,.95).fillRoundedRect(l.x+2,y-5,(l.w-4)*(off?clamp(u/1.23,0,1):remaining),7,3)
 if(flip){
  for(const a of [l.x+13,l.x+l.w-13]){
   g.fillStyle(0x432630).fillCircle(a,y,11).lineStyle(3,col).strokeCircle(a,y,10)
   const angle=Math.PI*(1-remaining)
   g.lineBetween(a-7*Math.cos(angle),y-7*Math.sin(angle),a+7*Math.cos(angle),y+7*Math.sin(angle))
  }
 }else for(let i=-2;i<=2;i++)g.fillStyle(col,.84).fillTriangle(x+37*i-6,y+12,x+37*i+6,y+12,x+37*i,y+23)
}
function previewDevices(s,dt,t){
 if(campaign)campaignDevices(s,dt,t)
 for(const m of s.shifts)shiftTile(s,m,dt)
 for(const w of s.wicks)hangingLight(s,w,dt,t)
 if(s.plume){
  const {l,img,aura}=s.plume
  if(!data.feather){
   const g=s.ink
   img.y=aura.y=l.y-48+Math.sin(t*4)*7
   for(const d of [-1,1])for(let n=0;n<3;n++){
    const x=img.x+d*(42-6*n),y=img.y+13*n
    g.fillStyle(0xffedbe,.97).fillTriangle(x,y,x-20*d,y-3,x+10*d,y-23)
   }
   if(s.b.center.x>1350&&s.b.center.x<2010)advise(s,tr('沿左上方树枝折返，触碰金羽','Climb back left and touch the golden feather.'))
   if(Math.hypot(s.b.center.x-img.x,s.b.center.y-img.y)<65){
    data.feather=true;save();bell();burst(s,img.x,img.y,29,0xffffc4)
    s.tip(tr('轻羽觉醒 · 空中再跳一次','Feather awakened. Jump again in midair.'))
    logPreview(s,'ability_granted',{ability:'feather',point:'canopy'})
   }
  }
  img.visible=aura.visible=!data.feather
 }
 if(s.z===2&&!s.trial&&s.b.center.x>5730&&!s.warned){
  s.warned=true;s.hp=s.maxHP;s.tip(tr('前方是烬羽的巢穴 · 生命已恢复','Ashwing awaits. Health restored.'))
 }
}
function scenery(s,dt,t){
 previewRoom(s)
 const cam=s.cam,w=cam.width,h=cam.height,range=Math.max(0,s.c.width-w)
 const reduced=s.reduced??=matchMedia('(prefers-reduced-motion: reduce)').matches
 const x=s.b.center.x
 const focus=campaign&&s.c.plan.turn&&x>s.c.plan.turn[0]&&x<s.c.plan.turn[1]?s.c.plan.turn[2]:!s.z&&!data.feather&&x>1360&&x<2120?1570:x+(reduced?0:120*s.face)
 const target=clamp(focus-w/2,0,range)
 cam.scrollX+=(target-cam.scrollX)*(1-Math.exp(-6.5*dt))
 const tex=s.bg,scale=Math.max(w/tex.width,(h+16)/tex.height)
 tex.setScale(scale)
 const slack=Math.max(0,tex.displayWidth-w),pan=reduced?0:Math.min(slack,range*.45)
 tex.setPosition(-(slack-pan)/2-(range?clamp(cam.scrollX/range,0,1):0)*pan,(h-tex.displayHeight)/2+(reduced?0:Math.sin(t*.19)*6))
}
function huntAshwing(s,a,dt){
 const b=s.b,p=a.img,g=s.mark
 const phase=a.clock<1?'circle':a.clock<2.1?'lock':a.clock<2.58?'dive':a.clock<4.87?'rest':'rise'
 if(a.mode!==phase){
  a.mode=phase
  if(phase==='lock'){
   a.origin=p.x;a.top=p.y;a.aim=clamp(b.center.x,515,1270)
  }
  if(phase==='rest')a.spent=false
  logPreview(s,'boss_cycle',{phase,cycle:a.round,aim:a.aim})
 }
 if(phase==='circle'){
  const dest=clamp(b.center.x+(b.center.x<900?250:-250),520,1280)
  p.x+=clamp(dest-p.x,-290*dt,290*dt);p.y=261+12*Math.sin(5*a.age)
 }else if(phase==='lock'){
  g.lineStyle(8,0x501735,.95).lineBetween(a.origin,a.top,a.aim,433)
  g.lineStyle(3,0xff8864,1).lineBetween(a.origin,a.top,a.aim,433)
  g.lineStyle(4,0xff4b51,1).strokeCircle(a.aim,433,52).strokeCircle(a.aim,433,18+31*(2.1-a.clock))
  g.fillStyle(0xfc3b45,.84).fillTriangle(a.aim-18,363,a.aim,384,a.aim+18,363)
 }else if(phase==='dive'){
  const f=(a.clock-2.1)/.48
  p.setPosition(a.origin+(a.aim-a.origin)*f,a.top+(433-a.top)*f)
  if(Math.hypot(b.center.x-p.x,b.center.y-p.y)<58)hurt(s,18)
 }else if(phase==='rest'){
  p.setPosition(a.aim,433)
  if(!a.spent){
   g.lineStyle(3,0xffde89,.94).strokeEllipse(p.x,p.y+34,137,17)
   for(let i=-1;i<=1;i++)g.fillStyle(0xffe892).fillCircle(p.x+i*18,p.y-51+Math.sin(a.age*7+i)*6,4)
  }
 }else{
  p.y=433-177*clamp((a.clock-4.87)/.64,0,1)
  if(a.clock>=5.51){a.clock=0;a.round++;a.aim=null}
 }
 p.setDisplaySize(phase==='rest'?148:216,phase==='rest'?76:125+13*Math.cos(a.age*15)).setFlipX(p.x<b.center.x)
 if(a.hit>0)p.setTintFill(0xffef99)
 else if(phase==='rest')p.setTint(a.spent?0x776f91:0xffdbad)
 else p.setTint(phase==='lock'||phase==='dive'?0xff8c80:0xb8eafa)
 a.aura.alpha=phase==='rest'?.16:.7
 if(phase!=='rest')g.lineStyle(3,0x99eafa,.84).strokeEllipse(p.x,p.y,208,148)
 $('clue').textContent=phase==='rest'&&!a.spent?tr('收翼 · 蓄力反击','Wings folded · Strike'):phase==='lock'?tr('已锁定 · 横移躲开','Locked · Move aside'):tr('护盾开启','Shielded')
}
function folio(page,backToMap){
 const [key,z,hint,english]=[
  ['ashwing',2,'红线锁定后移开。等它收翼，再向它蓄力。','Sidestep the red mark. Strike when the wings fold.'],
  ['tidebreaker',6,'浪头贴地而来。跃过水面，落在钳侧反击。','Leap the wave and land beside the claw.'],
  ['frostweaver',9,'将落冰引向旧位置，离开标记后回身。','Lure the ice to one side and turn as it falls.'],
  ['moonkeeper',13,'迎向金光，轻点回响。看见红刺就跳。','Tap Echo to parry gold. Leap over crimson thorns.']
 ][page]
 const name=z===13?woodTitle(z):wardens[z][en?1:0]
 const next=()=>folio((page+1)%4,backToMap)
 dialog(name,'<img class="folio" alt="'+name+'" src="'+portraits[key]+'"><span>'+tr(hint,english)+'</span>',
  [[tr('上一页','Previous'),()=>folio((page+3)%4,backToMap)],[tr('下一页','Next'),next],[tr('返回选关','Return'),backToMap]],
  tr('守卫图鉴','Guardians')+'   ✦   '+(page+1)+' / 4',backToMap)
 primary=next
}
