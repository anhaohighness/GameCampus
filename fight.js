// Material, brake acceleration (px/s²), visible top inside the atlas cell.
const surfaces=[
 ['绒苔','Moss',1780,.49],['秋木','Bark',1220,.47],['霜晶','Ice',470,.47],
 ['紫辉','Amethyst',790,.43],['枫叶','Maple',1050,.41],['青铜','Bronze',920,.45],
 ['水岩','Slate',620,.39],['伞菌','Mycelium',1490,.39],['熔壳','Cinder',2070,.4],
 ['刺根','Root',2310,.36],['云羽','Feather',1320,.34],['琥珀','Amber',2760,.33]
]
function prologue(){
 const path=[[0,330,531],[445,1050,473],[1610,372,296,'end']].map(([x,w,y,tag],i)=>({x,w,y,i,tag,k:i,gap:i?115:0}))
 return {path,ledges:path,orbs:[],width:1982,bg:'forest',hints:[],name:tr('萤灯试炼','First Flight')}
}
function floorType(s){
 const l=s.c.ledges.find(a=>a.floor.body.enable&&Math.abs(a.y-s.b.bottom)<9&&s.b.center.x>a.x-16&&s.b.center.x<a.x+a.w+16)
 return l?.material??-1
}
let stickAxis=0,stickY=0,stickID=null
function releaseStick(){
 stickID=null;stickAxis=0;stickY=0
 $('thumb').style.transform=''
}
function bindStick(){
 const pad=$('stick')
 const move=e=>{
  if(e.pointerId!==stickID)return
  const r=pad.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)*176/r.width,dy=(e.clientY-r.top-r.height/2)*176/r.height
  const k=Math.min(1,49/(Math.hypot(dx,dy)||1))
  stickY=Math.sign(dy)*clamp((Math.abs(dy*k)/49-.13)/.87,0,1)
  stickAxis=Math.sign(dx)*clamp((Math.abs(dx*k)/49-.13)/.87,0,1)
  $('thumb').style.transform='translate('+dx*k+'px,'+dy*k+'px)'
 }
 pad.onpointerdown=e=>{if(stickID!==null)return;e.preventDefault();stickID=e.pointerId;pad.setPointerCapture(stickID);move(e)}
 pad.onpointermove=move
 pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{if(e.pointerId===stickID)releaseStick()}
}
function setupFight(s){
 s.maxHP=100+(s.stag?memoryCount()*20:0)
 s.mark=s.add.graphics().setDepth(11)
 s.label=s.add.text(0,0,'',{font:'bold 15px "Microsoft YaHei",sans-serif',padding:{x:9,y:4},backgroundColor:'#061d31dc',color:'#ffe7ae'}).setOrigin(.5,1).setDepth(17)
 s.gifts=[];s.bird=null
 if(s.trial){
  s.bird={img:s.add.image(1200,240,'bat').setDepth(8).setDisplaySize(251,157),aura:glow(s,1200,240,305,0xff6666,.78).setDepth(6)}
 }
 $('bossline').hidden=true
 $('intro').hidden=true
}
function resetFight(s){
 for(const item of s.gifts){item.icon.destroy();item.aura.destroy()}
 s.gifts=[];s.label.visible=true;s.hero.clearTint().setAlpha(1)
 Object.assign(s,{hp:s.maxHP,parry:0,immune:0,charge:0,casting:false,flashTime:0,jumpCD:0,rest:0,hasWing:false,
  boosted:0,slick:0,flying:0,helpTimer:0,helpCount:0,chargeReady:false,blade:null})
 if(s.bird){
  const b=s.bird
  if(campaign){b.img.setAngle(0);b.patternRound=-1;b.previousTier=-1;b.tier=0}
  Object.assign(b,{life:s.trialWon?0:wardens[s.z][2],aim:null,side:1,phase:'sleep',age:0,clock:0,round:0,hit:0})
  b.img.setPosition(1220,249).setVisible(false).clearTint();b.aura.visible=false
  if(s.z!==2)b.img.visible=false
 }
 $('bossline').hidden=true;$('intro').hidden=true
}
function tag(s,text,tint,life=.65){
 s.flashTime=life;s.feedback=text;s.tagColor=tint
}
function labelPop(s,x,y,msg,col){
 const p=s.add.text(x,y,msg,{font:'bold 24px "Microsoft YaHei",sans-serif',color:col,stroke:'#021527',strokeThickness:4}).setOrigin(.5).setDepth(18)
 s.tweens.add({targets:p,y:y-58,alpha:0,duration:820,ease:'Quad.easeOut',onComplete:()=>p.destroy()})
}
function hurt(s,amount=20){
 if(s.dying||s.immune>0||s.leaving)return
 s.hp=Math.max(0,s.hp-amount);s.immune=1.3
 tag(s,tr('受伤','HURT')+' −'+amount,'#ff9889')
 s.cam.shake(135,.005);fx(231,72,.23,.065)
 burst(s,s.b.center.x,s.b.center.y,11,0xff8056)
 if(!s.hp)s.revive()
}
const boons=[
 ['露心','Dew','✚',0xff766a],['风铃','Gale','»',0x7bffb5],
 ['流璃','Slip','≈',0x79cdff],['星翎','Wings','✦',0xfed378]
]
function drop(s,x,y,forced=-1){
 const r=Math.random(),type=preview?(forced>=0||r<.18?0:-1):forced>=0?forced:r<.025?3:r<.105?2:r<.225?1:r<.405?0:-1
 if(type<0)return
 let l=s.c.ledges.filter(l=>l.floor.body.enable&&x>=l.x-55&&x<=l.x+l.w+55).sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y))[0]
 if(!l)l=s.c.path.reduce((a,b)=>Math.abs(x-a.x-a.w/2)<Math.abs(x-b.x-b.w/2)?a:b)
 x=clamp(x,l.x+24,l.x+l.w-24)
 const end=l.y-35,def=boons[type],aura=glow(s,x,end,95,def[3],.86).setDepth(8)
 const icon=s.add.text(x,end,def[2],{font:'bold 30px Georgia',color:'#'+def[3].toString(16),stroke:'#06182c',strokeThickness:5}).setOrigin(.5).setDepth(9)
 s.gifts.push({x,end,icon,aura,type,age:0,ttl:forced<0?8:6})
}
function gifts(s,dt){
 if(pressed.wing&&s.hasWing&&!s.attached){
  s.hasWing=false;s.flying=4;bell()
  s.tip(tr('星翎　·　按住跳跃上升，松开缓降','Wings   ·   Hold jump to rise, release to float.'))
 }
 for(const it of [...s.gifts]){
  const {type,x,end,icon,aura}=it
  it.age+=dt
  const y=end-Math.max(0,1-it.age*2)*65+Math.sin(it.age*4)*4
  aura.y=icon.y=y
  const left=it.ttl-it.age
  aura.alpha=icon.alpha=left<1.8?.54+.44*Math.sin(left*19):.94
  const take=it.age>.28&&left>0&&Math.hypot(x-s.b.center.x,y-s.b.center.y)<58
  if(take){
   if(type===0)s.hp=Math.min(s.maxHP,s.hp+35)
   if(type===1)s.boosted=6
   if(type===2)s.slick=4
   if(type===3)s.hasWing=true
   const note=[tr('露心 +35','Dew +35'),tr('风铃 · 加速 6 秒','Gale · 6s'),tr('流璃 · 零摩擦 4 秒','Slip · 4s'),tr('星翎 · Q 或羽键飞行一次','Wings · Press Q or the wing once')][type]
   s.tip(note,2300);labelPop(s,x,y-33,boons[type][en?1:0],'#fff1a6');bell()
  }
  if(take||left<=0){icon.destroy();aura.destroy();s.gifts.splice(s.gifts.indexOf(it),1)}
 }
 const battle=(s.bird&&s.bird.life>0&&!['sleep','intro'].includes(s.bird.phase))||s.stag?.life>0
 if(battle&&(s.helpTimer+=dt)>=(s.stag?9:s.z===9?10:s.z===6?11:13)){
  s.helpTimer=0;s.helpCount++
  const center=s.bird?930:343,offset=s.b.center.x<center?155:-155
  const choice=s.hp<=s.maxHP*.65||s.helpCount%2?0:s.stag||s.z===9?3:1
  drop(s,center+offset,480,choice)
  s.tip(tr('援助落地　·　6 秒内拾取','A gift has fallen. Pick it up in 6s.'),1800)
 }
}
function insideBlade(s,x,y){
 const a=s.blade
 if(!a)return false
 const yaw=a.yaw??(a.face>0?0:Math.PI)
 const c=Math.cos(yaw),v=Math.sin(yaw)
 const dx=(x-a.x)*c+(y-a.y)*v,dy=(y-a.y)*c-(x-a.x)*v
 return dx>=0&&dx*dx+dy*dy<=a.radius*a.radius&&Math.abs(dy)<=dx*.7813
}
function bladeArt(s,t){
 const g=s.mark,b=s.b
 const a=s.casting?{x:b.center.x,y:b.center.y-10,face:s.face,yaw:campaign?s.aim:undefined,radius:204}:s.blade
 if(!a)return
 const progress=s.casting?Math.min(1,s.charge/.32):1
 const hue=s.casting?progress<1?0x97eeff:0xffd373:s.landed?0xffefad:0xc6d1ff
 const center=a.yaw??(a.face>0?0:Math.PI),h=.6632
 const point=(r,u)=>({x:a.x+Math.cos(center+u)*r,y:a.y+Math.sin(center+u)*r})
 const sector=(r,alpha)=>{
  const ps=[{x:a.x,y:a.y}]
  for(let i=0;i<=26;i++)ps.push(point(r,h*(i/13-1)))
  g.fillStyle(hue,alpha).fillPoints(ps,true)
 }
 sector(a.radius,.10);sector(a.radius*progress,.13)
 // Sweep a tapered stroke across the same sector used by collision checks.
 const u=s.casting?progress:clamp(1-s.pulse/.21,0,1)
 const sweep=s.casting?1:Math.min(1,u*1.65)
 for(let j=0;j<36;j++){
  const v=j/36,w=(j+1)/36
  if(v>sweep)break
  const r=a.radius*(s.casting?progress:.92-.17*u)
  const m=point(r,h*(2*v-1)),n=point(r,h*(2*w-1))
  const weight=Math.sin(w*Math.PI)
  g.lineStyle(2+weight*(s.casting?2:13),hue,s.casting?.64:1-u).lineBetween(m.x,m.y,n.x,n.y)
  if(!s.casting)g.lineStyle(2,0xfffdf2,1-u).lineBetween(m.x,m.y,n.x,n.y)
 }
 if(s.casting){
  const focus=point(36,0)
  g.fillStyle(hue,.18).fillCircle(focus.x,focus.y,11+progress*9+Math.sin(t*19)*3)
  g.fillStyle(0xfffde7,.96).fillCircle(focus.x,focus.y,3+progress*4)
 }
 for(const u of [-h,h]){let p=point(a.radius,u);g.lineStyle(2,hue,.9).lineBetween(a.x,a.y,p.x,p.y)}
 for(let i=0;i<=18;i++){
  const p=point(a.radius,h*(i/9-1));g.fillStyle(hue,.96).fillCircle(p.x,p.y,i%3?1.6:3.2)
 }
 const p=point(a.radius*progress,0);g.lineStyle(3,hue,.94).lineBetween(a.x,a.y,p.x,p.y)
 for(let i=0;i<14;i++){
  const u=h*Math.sin(i*48),q=point(204*(s.casting?1-(t*1.9+i*.17)%1:1-s.pulse/.21),u)
  g.fillStyle(hue,.9).fillCircle(q.x,q.y,1+i%3)
 }
}

function combat(s,t,dt){
 s.mark.clear()
 for(const k of ['parry','jumpCD','rest','immune','flashTime','flying','boosted','slick','pulse'])s[k]=Math.max(0,s[k]-dt)
 const b=s.b,x=b.center.x,y=b.center.y
 if(s.pulse<=0)s.blade=null
 if(s.bird)raptor(s,dt)
 if(s.dying)return
 gifts(s,dt)
 const nearBell=s.z&&s.chimes?.some(k=>Math.abs(x-k.x)<116&&Math.abs(b.bottom-k.l.y)<32)
 const nearEmber=s.z&&s.c.orbs.some(i=>{const l=s.c.path[i];return !l.open&&Math.hypot(x-l.core.x,y-l.core.y)<201})
 s.useDevice=!!pressed.pulse&&(nearBell||nearEmber||(preview&&litTarget(s)))
 if(pressed.pulse&&(s.stag?.life||campaign&&trainingField(s))&&!s.attached){
  s.parry=.29;s.useDevice=true;fx(503,712,.12,.034)
 }
 if(s.parry>0)s.mark.lineStyle(3,0xffd98f,s.parry*3).strokeCircle(x,y,40+(.29-s.parry)*135)
 if(pressed.pulse&&!s.useDevice&&!s.attached){
  if(s.rest>0)tag(s,tr('冷却 ','Wait ')+s.rest.toFixed(1),'#9edcff',.33)
  else {s.aim=s.face>0?0:Math.PI;s.casting=true;s.charge=0;s.chargeReady=false;fx(262,660,.32,.02)}
 }
 if(s.casting&&s.attached)s.casting=false
 if(campaign&&s.casting)aimBlade(s)
 if(s.casting){
  if(held.pulse){
   s.charge+=dt
   if(s.charge>=.32&&!s.chargeReady){s.chargeReady=true;fx(760,1150,.14,.029);burst(s,x,y,10,0xffdc75)}
  }else{
   s.casting=false
   if(s.charge>=.32){
    s.pulse=.21;if(!preview)s.rest=2.4;s.landed=false
    s.blade={x,y:y-10,face:s.face,yaw:campaign?s.aim:undefined,radius:204}
    fx(750,133,.22,.06,0,'triangle')
    const hit=(px,py)=>{
     s.landed=true;burst(s,px,py,24,0xffcb64,167);labelPop(s,px,py-30,tr('命中','HIT'),'#ffe392')
    }
    guardHit(s,hit)
    for(const o of s.objects)if(o.tag==='bat'&&!o.gone&&insideBlade(s,o.img.x,o.img.y)){
     hit(o.img.x,o.img.y);drop(s,o.x,o.y);o.gone=true;o.aura.destroy();o.img.destroy()
    }
    for(const m of s.pack){
     if(m.gone)continue
     if(m.bolt&&insideBlade(s,m.bolt.x,m.bolt.y)){hit(m.bolt.x,m.bolt.y);m.bolt=null}
     if(insideBlade(s,m.px,m.py)){hit(m.px,m.py);drop(s,m.px,m.py);m.gone=true;m.aura.visible=false;m.bolt=null}
    }
    const a=s.bird
    const blocked=campaign&&s.z===2&&a?.life&&a.phase==='fight'&&(a.mode!=='rest'||a.spent)&&insideBlade(s,a.img.x,a.img.y)
    if(a&&a.life>0&&a.phase==='fight'&&(!preview||s.z!==2||a.mode==='rest'&&!a.spent)&&insideBlade(s,a.img.x,a.img.y)){
     if(preview){a.spent=true;logPreview(s,'boss_hit',{cycle:a.round})}
     hit(a.img.x,a.img.y);a.life--;a.hit=.25;s.helpTimer=0
     if(!a.life){
      if(preview){tune(s.c.theme.music);$('clue').textContent=''}
      s.trialWon=true;a.phase='done';a.img.visible=a.aura.visible=false
      s.cam.flash(430,255,222,149);bell()
      s.tip(tr('守卫已退 · 二段跳登上右侧月门','Jump twice to reach the gate.'),6400)
     }
    }
    if(preview){s.rest=s.recovery=s.landed?1.2:.6;logPreview(s,'attack_resolved',{result:s.landed?'hit':'miss',recovery:s.rest,target:s.bird?'boss':'field'})}
    if(s.landed){s.cam.shake(80,.003);fx(523,1160,.17);tag(s,tr('命中！','HIT!'),'#ffde77')}
    else{tag(s,blocked?tr('护盾抵挡','BLOCKED'):tr('落空 · MISS','MISS'),'#bcbeea');fx(262,110,.26,.03)}
   }else{tag(s,tr('蓄力不足','Too early'),'#ffa47d');if(preview)logPreview(s,'attack_resolved',{result:'short',recovery:0})}
  }
 }
 bladeArt(s,t)
}
function raptor(s,dt){
 const a=s.bird,b=s.b,x=b.center.x
 if(!a.life)return
 if(a.phase==='sleep'){
  if(x<490)return
  if(preview){tune(s.z===9?2:3);a.mode=null;a.spent=false}
  a.phase='intro';a.clock=2.35;s.hintTime=0;a.img.visible=a.aura.visible=true
  $('intro').innerHTML=woodTitle(s.z)+'　/　'+String(s.z+1).padStart(2,'0')+'<br><b>'+wardens[s.z][en?1:0]+'</b>'
  $('intro').hidden=false
  s.cam.shake(180,.003)
 }
 if(x>1324||x<471){const vy=b.velocity.y;b.reset(clamp(x,474,1322),b.center.y);b.setVelocity(0,vy)}
 if(a.phase==='intro'){
  a.clock-=dt
  const u=clamp(1-a.clock/2.35,0,1)
  a.img.setPosition(1310-476*u,98+288*u+42*Math.sin(u*Math.PI))
  a.img.setDisplaySize(251-37*u,136+18*Math.sin(u*52))
  if(a.clock<=0){
   $('intro').hidden=true;a.phase='fight';a.clock=0;a.origin=834
   s.tip(preview&&s.z===2?hintFor(s):s.z===6?tr('铠钳挥出浪潮时起跳，落地近身蓄力','Jump the wave, then charge at close range.'):s.z===9?tr('冰柱会锁定脚下，横移避开再回身出招','Step out of the marked lane. Turn and strike.'):tr('面向它，蓄力至金色再松手。看见红线就侧移！','Face it. Release at gold. Dodge when the red line appears!'),4100)
  }
 }else{
  a.age+=dt;a.hit-=dt;a.clock+=dt
  if(s.z!==2)warden(s,dt)
  else if(preview)huntAshwing(s,a,dt)
  else{
  const fast=a.life<=2,span=fast?3.42:4.26
  if(a.clock>=span){a.clock=0;a.round++;a.origin=a.img.x;a.aim=null}
  const u=a.clock/span
  if(u<.35){
   const side=x<900?1:-1
   a.img.x+=clamp(clamp(x+side*157,526,1320)-a.img.x,-162*dt,162*dt)
   a.img.y=379+Math.sin(a.age*4)*18
  }else if(u<.58){
   if(a.aim==null){a.aim=clamp(x+b.velocity.x*.23,495,1310);a.origin=a.img.x}
   s.mark.lineStyle(3,0xff7047).lineBetween(a.img.x,a.img.y,a.aim,444)
   a.img.y=376-100*(u-.35)
  }else if(u<.79){
   const v=(u-.58)/.21
   a.img.setPosition(a.origin+(a.aim-a.origin)*v,353+91*Math.sin(v*1.57))
   if(Math.hypot(x-a.img.x,b.center.y-a.img.y)<63)hurt(s,18)
  }else a.img.y=434-16*Math.sin((u-.79)*14)
  a.img.setDisplaySize(214,111+Math.sin(a.age*14)*17).setFlipX(a.img.x<x)
  if(a.hit>0)a.img.setTintFill(0xffffbc)
  else if(u>.35&&u<.79)a.img.setTint(0xff9975)
  else a.img.clearTint()
  }
 }
 if(s.z!==2)drawWarden(s)
 if(campaign&&a.phase==='fight')bossAct(s,a)
 a.aura.setPosition(a.img.x,a.img.y)
}
function battleHUD(s){
 const b=s.b,mat=floorType(s),tagName=(s.flying?tr('飞行','Flight'):s.attached?tr('牵丝','Tether'):s.slick?tr('流璃','Slip'):s.boosted?tr('疾风','Gale'):s.hp<=30?tr('濒危','Critical'):tr('舞星','Star'))
 const name=s.casting?s.charge>=.32?tr('蓄满 · 松手','Release'):tr('蓄力','Charging'):s.flashTime>0?s.feedback:tagName
 s.label.setText(name).setColor(s.casting?'#ffdc73':s.flashTime?s.tagColor:s.hp<=30?'#ff8b7b':'#c5fff0').setPosition(b.center.x,b.bottom-94).setVisible(!s.dying&&!s.leaving)
 if(s.immune>0)s.hero.setTint(0xffac9b).setAlpha(.76+.24*Math.cos(s.immune*28))
 else s.hero.clearTint().setAlpha(1)
 $('vital').style.width=(100*s.hp/s.maxHP)+'%'
 $('health').textContent=s.hp+' / '+s.maxHP
 const sec=n=>(Math.ceil(n*10)/10).toFixed(1)
 const f=s.casting?Math.min(1,s.charge/.32):1-s.rest/(preview?s.recovery||1.2:2.4)
 $('castbar').style.width=100*f+'%'
 $('castbar').style.background=s.casting?'#ffcc6a':'#76f2df'
 $('reload').textContent=s.casting?(f>=1?tr('松手','Release'):tr('蓄力','Charge')):s.rest?sec(s.rest)+'s':tr('就绪','Ready')
 $('pulse').classList.toggle('ready',s.rest===0)
 $('pulse').dataset.wait=s.rest?sec(s.rest):''
 const leap=!data.feather?tr('轻羽未解锁','Locked'):s.jumpCD?sec(s.jumpCD)+'s':s.extra?tr('轻羽就绪','Feather'):tr('落地恢复','Land')
 $('leap').textContent=leap;$('jump').dataset.wait=s.jumpCD?sec(s.jumpCD):''
 $('ground').textContent=mat<0?tr('空中','Air'):surfaces[mat][en?1:0]
 $('buff').textContent=[s.flying?tr('飞行 ','Flight ')+sec(s.flying):'',s.slick?tr('零摩擦 ','Slip ')+sec(s.slick):'',s.boosted?tr('加速 ','Gale ')+sec(s.boosted):''].filter(Boolean).join(' · ')
 show('wing',s.hasWing);$('wing').textContent=touch?'✦':tr('Q 飞行','Q Fly')
 $('reserve').textContent=s.hasWing?tr('Q · 星翎','Q · Wings'):''
 const a=s.bird||s.stag
 $('bossline').hidden=!a||!a.life||a.phase==='sleep'||a.phase==='intro'
 if(a?.life){$('bossname').textContent=s.bird?wardens[s.z][en?1:0]:tr('守月之鹿','MOON KEEPER');if(campaign)$('bossname').textContent+='   ·   '+['Ⅰ','Ⅱ','Ⅲ'][s.stag?bossTier(13,a.life):a.tier]
 $('bossbar').style.width=100*a.life/(s.bird?wardens[s.z][2]:6)+'%'}
}
