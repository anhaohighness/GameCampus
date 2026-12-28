// Tethers and traps use world coordinates. A lock checks the full crossing, even during a dash.
function makeMechanisms(s){
 const path=s.c.path
 s.rings=[];s.gates=[];s.fragile=[];s.ink=s.add.graphics().setDepth(8);s.thread=s.add.graphics().setDepth(11)
 if(s.trial){if(preview)initTrail(s);return}
 const ring=(i,dx,y,required=true)=>{
  const x=path[i].x+path[i].w+dx
  const a={x,y,required,i,lit:false,halo:glow(s,x,y,128,0xffb449).setDepth(7)}
  s.rings.push(a)
  if(required)s.gates.push({x:x+153,a})
 }
 const pad=(i,seconds)=>{
  const l=path[i];s.gates.push({i,x:l.x+l.w+110,pad:l.x+l.w-85,y:l.y,seconds,left:0})
 }
 if(preview)return initTrail(s,ring)
 if(s.z){
  for(const [i,twin] of s.c.bridges){
   if(twin){ring(i,248,192);ring(i,766,104)}
   else ring(i,241,132)
  }
  for(const i of s.c.plates)pad(i,Math.max(1.1,2.5-s.z*.11))
  for(const i of s.c.cracks)s.fragile.push({l:path[i],limit:s.z<6?1.25:.94,phase:'solid',clock:0})
  setupWood(s)
 }else if(s.idx===0){ring(5,241,132)}
 if(s.idx===1){pad(1,2.7);ring(5,259,184);pad(15,2.3)}
 if(s.idx===2){pad(4,2.1);ring(17,248,192);ring(17,766,104)}
 for(const j of [[],[11,16],[6,15]][s.idx]){
  const l=path[j];s.fragile.push({l,limit:s.idx===1?1.15:.85,phase:'solid',clock:0})
 }
}
function restoreDevices(s){
 if(s.z&&!s.trial)resetWood(s)
 for(const w of s.winds){w.ridden=false;w.last=-100;w.charge=0}
 s.attached=null;s.fly=0;s.rehook=0;s.lastRing=null;for(let g of s.gates)g.passed=false;s.remind=-1;s.latchReady=true;s.thread.clear()
 for(const a of s.rings)a.lit=false
 for(const g of s.gates)if(!g.a)g.left=0
 for(const f of s.fragile){
  f.phase='solid';f.clock=0;f.l.floor.body.enable=true
  f.l.land.setVisible(true).setAlpha(1).setX(f.l.x+f.l.w/2).setTint(f.l.tint)
 }
 for(const o of s.objects)if(o.tag==='bat'&&!o.gone){
  o.state='wait';o.timer=0;o.img.clearTint().setPosition(o.x,o.y-103);o.aura.setPosition(o.img.x,o.img.y)
 }
}
function stopTether(s){
 let a=s.attached;if(!a)return
 const speed=s.omega*s.length
 s.attached=null;s.rehook=.115;s.lastRing=a;s.fly=.57;s.extra=true;s.canDash=true
 s.b.setAllowGravity(true);s.b.setVelocity(clamp(Math.cos(s.angle)*speed,-855,855),clamp(-Math.sin(s.angle)*speed,-780,780))
 s.thread.clear();burst(s,s.b.center.x,s.b.center.y,8,0x93ffdf,40);fx(580,980,.16,.025)
}
function swing(s,dt,dir){
 const b=s.b,x=b.center.x,y=b.center.y
 s.rehook-=dt;s.fly-=dt
 if(!held.hook)s.latchReady=true
 if(!s.attached&&held.hook&&s.latchReady&&s.dashing<=0){
  const list=s.rings.filter(a=>(!preview||readyRing(a))&&!(a===s.lastRing&&a.lit&&dir>=0&&x>a.x&&s.rings.some(n=>n.i===a.i&&n.x>x&&!n.lit))&&Math.abs(x-a.x)<365&&y>a.y+14&&Math.hypot(y-a.y,x-a.x)<482&&(a!==s.lastRing||s.rehook<=0))
  list.sort((a,b)=>Math.abs(a.x-x)+(a.lit?300:0)-Math.abs(b.x-x)-(b.lit?300:0))
  const a=list[0]
  if(a){
   s.attached=a;s.latchReady=false;s.coyote=0;s.buffer=0;s.fly=0
   s.length=clamp(Math.hypot(x-a.x,y-a.y),142,394)
   s.angle=Math.atan2(x-a.x,y-a.y)
   s.omega=clamp((b.velocity.x*Math.cos(s.angle)-b.velocity.y*Math.sin(s.angle))/s.length,-2.5,2.5)
   if(s.angle<-.26)s.omega=Math.max(.94,s.omega)
   b.setAllowGravity(false);b.stop();fx(528,850,.25,.039)
   if(a.required)s.tip(tr('拉过星环下方，变青后松手飞出','Swing past the ring. Release when it shines blue.'),1850)
  }
 }
 const a=s.attached
 if(!a)return false
 if(preview&&!held.hook){stopTether(s);return false}
 s.buffer=0;pressed.jump=false;pressed.dash=false
 if(!held.hook){stopTether(s);return false}
 const h=dt/3
 for(let j=0;j<3;j++){
  s.omega+=h*(-1850*Math.sin(s.angle)/s.length+dir*2.45*Math.cos(s.angle)-.13*s.omega)
  s.omega=clamp(s.omega,-3.4,3.4)
  s.angle+=s.omega*h
  if(Math.abs(s.angle)>1.36){s.angle=Math.sign(s.angle)*1.36;s.omega*=-.59}
 }
 let px=a.x+Math.sin(s.angle)*s.length,py=a.y+Math.cos(s.angle)*s.length
 b.reset(px,py);b.setAllowGravity(false);s.face=s.omega<0?-1:1
 if(s.angle>=.43&&!a.lit){
  a.lit=true;burst(s,a.x,a.y,20,0x73ffff);fx(880,1397,.36,.042)
  if(preview&&a.wick&&a.slot<a.wick.count-1)s.tip(tr('松手，再按住接下一环','Release, then hold again'),1200)
  else if(a.required)s.tip(tr('星锁已开　·　松手飞出','Seal opened   ·   Release the thread'),1240)
 }
 s.thread.lineStyle(7,0xffda78,.23).lineBetween(a.x,a.y,px,py)
 s.thread.lineStyle(2.6,a.lit?0x96fffc:0xffedb0,1).lineBetween(a.x,a.y,px,py)
 for(let j=1;j<7;j++)s.thread.fillStyle(0xfff5cb,1).fillCircle(a.x+(px-a.x)*j/7,a.y+(py-a.y)*j/7,2.8)
 return true
}
function advise(s,msg){
 if(s.elapsed>s.remind){s.tip(msg,2450);s.remind=s.elapsed+2350}
}
function devices(s,dt,t){
 const b=s.b,x=b.center.x,y=b.center.y,ink=s.ink
 if(preview){
  previewDevices(s,dt,t)
  if(s.bird?.life&&s.bird.phase!=='sleep')for(const x of [454,1341])sealArt(s,x,tr('决斗中','Duel'))
  if(campaign)for(const w of s.winds)if(!w.ridden&&s.b.center.x>w.left-385&&s.b.center.x<w.right+90)sealArt(s,w.right-15,tr('按住跳跃','Hold jump'))
  if(s.stag?.life)sealArt(s,715,tr('弹反金光','Parry gold'))
 }
 updateRooms(s,t)
 if(s.dying)return
 const ground=b.blocked.down||b.touching.down
 let ready=false
 for(const a of s.rings){
  if(preview){
   a.halo.visible=readyRing(a)
   if(!a.halo.visible){
    if(a.wick.clear&&Math.abs(a.x-x)<1100){
     ink.lineStyle(2,0xafe6ff,.52).strokeCircle(a.x,a.y,21).lineBetween(a.x,0,a.x,a.y-21)
     ink.fillStyle(0xe3fbff,.85).fillCircle(a.x,a.y,5)
    }
    continue
   }
  }
  const d=Math.hypot(a.x-x,a.y-y),can=d<482&&Math.abs(a.x-x)<365&&y>a.y+14
  ready=ready||can
  let color=a.lit?0x71fff2:0xffd37d
  a.halo.setTint(color).setAlpha(can?.89:.46)
  if(Math.abs(a.x-x)>1200)continue
  ink.lineStyle(1.6,color,.68).lineBetween(a.x,0,a.x,a.y-25)
  ink.fillStyle(0x0c253e,.87).fillCircle(a.x,a.y,24)
  ink.lineStyle(can?3:1.5,color,.95).strokeCircle(a.x,a.y,22).strokeCircle(a.x,a.y,can?30+Math.sin(5*t)*3:27)
  for(let j=0;j<4;j++){
   const r=j*Math.PI/2+t*.74
   ink.fillStyle(color).fillCircle(a.x+27*Math.cos(r),a.y+27*Math.sin(r),3)
  }
  const xx=a.x,yy=a.y
  ink.fillStyle(color).fillTriangle(xx-10,yy,xx,yy-16,xx+10,yy).fillTriangle(xx-10,yy,xx,yy+16,xx+10,yy)
  if(!s.attached&&!a.lit&&(a.required||x>411)&&x<a.x-24&&a.x-x<386&&ground)advise(s,a.required?(s.rings.some(r=>r!==a&&r.i===a.i)?tr(touch?'按住星环，变青松手，再按住接下一环':'按住 E，变青松手，再按住接下一环',touch?'Hold the ring, release on blue, then hold again.':'Hold E, release on blue, then hold E again.'):tr(touch?'靠近边缘，按住星环荡过星锁':'靠近边缘，按住 E 荡过星锁',touch?'Hold the ring at the edge.':'At the edge, hold E to swing.')):tr(touch?'按住星环试荡，松手飞出':'按住 E 试荡，松手飞出',touch?'Hold the ring to swing. Release to fly.':'Hold E to swing. Release to fly.'))
 }
 $('hook').classList.toggle('ready',ready||!!s.attached)
 for(const g of s.gates){
  if(Math.abs(g.x-x)>1250)continue
  if(preview&&g.a?.wick&&!readyRing(g.a))continue
  if(!g.a){
   const on=ground&&Math.abs(x-g.pad)<79&&Math.abs(b.bottom-g.y)<7
   if(on&&!g.left){fx(412,824,.31);s.tip(tr('踏板已亮　·　趁光门开启穿过','Plate lit   ·   Cross before the gate closes'),1620)}
   g.left=on?g.seconds:Math.max(0,g.left-dt)
   ink.fillStyle(0x081b2d,.9).fillRoundedRect(g.pad-69,g.y-9,138,15,5)
   ink.fillStyle(g.left?0x6dfbec:0xffc865).fillRoundedRect(g.pad-65,g.y-7,130,8,4)
   for(let j=-1;j<=1;j++)ink.fillStyle(0xffecb2).fillTriangle(g.pad-7+j*25,g.y-26,g.pad+j*25,g.y-17,g.pad+7+j*25,g.y-26)
   if(!g.left&&x<g.pad-78&&x>g.pad-398)advise(s,tr('落到金色踏板上，开启限时光门','Land on the gold plate to open the timed gate.'))
  }
  const open=g.a?g.a.lit:g.left>0
  const color=open?0x71fff1:0xff6879
  if(!open&&x>g.x-16&&x<g.x+96&&!g.passed){
   if(s.attached&&s.attached!==g.a)stopTether(s)
   const vy=b.velocity.y;b.reset(g.x-17,y);b.setVelocity(0,vy)
   if(s.dashing>0){s.dashing=0;b.setAllowGravity(true)}
   advise(s,g.a?tr('星锁未开　·　牵住金环，向右荡','Hold the golden ring and swing right.'):tr('先踩金色踏板','Step on the gold plate first.'))
  }
  g.passed=b.center.x>=g.x+14
  if(preview&&!open){
   sealArt(s,g.x,(g.a.wick?(g.a.slot+1)+' / '+g.a.wick.count+'  ':'')+tr('荡过星环','Swing through'));continue
  }
  if(open){
   const fraction=g.a?1:g.left/g.seconds
   ink.lineStyle(2,color,.38).lineBetween(g.x,0,g.x,80)
   ink.fillStyle(0x071728,.74).fillRoundedRect(g.x-48,86,96,10,5)
   ink.fillStyle(color).fillRoundedRect(g.x-46,88,92*fraction,6,3)
  }else{
   ink.lineStyle(23,0xff365d,.16).lineBetween(g.x,0,g.x,725)
   ink.lineStyle(3,color,.89).lineBetween(g.x-5,0,g.x-5,720).lineBetween(g.x+5,0,g.x+5,720)
   for(let j=0;j<6;j++){
    let v=(j*132+32*t)%792-20
    ink.fillStyle(0x431936,.97).fillCircle(g.x,v,15).lineStyle(2,color,1).strokeCircle(g.x,v,14)
    ink.fillStyle(0xffccb2).fillTriangle(g.x-6,v+6,g.x,v-8,g.x+6,v+6)
   }
  }
 }
 for(const f of s.fragile){
  const l=f.l,m=l.x+l.w/2
  if(f.phase==='solid'&&ground&&Math.abs(x-m)<l.w/2+15&&Math.abs(b.bottom-l.y)<6){
   f.phase='cracking';f.clock=f.limit;fx(230,98,.35,.055,0,'triangle')
   s.tip(tr('裂台将坠　·　立即起跳','The ledge is breaking. Jump!'),1100)
  }
  if(f.phase==='cracking'){
   f.clock-=dt;l.land.x=m+Math.sin(t*70)*(1-f.clock/f.limit)*4
   if(f.clock<.46)l.land.setTint(0xff8480)
   if(f.clock<=0){
    l.floor.body.enable=false;l.land.visible=false;burst(s,m,l.y,20,0xff987d)
    f.phase='gone';f.clock=2.6
   }
  }else if(f.phase==='gone'&&(f.clock-=dt)<=0){
   f.phase='solid';l.floor.body.enable=true;l.land.setVisible(true).setX(m).setTint(l.tint)
  }
  if(Math.abs(m-x)>1100)continue
  ink.lineStyle(2.4,0xffdc85,f.phase==='gone'?.27:.97)
  for(let j=-2;j<=2;j++){
   const u=m+j*37
   ink.beginPath().moveTo(u-8,l.y-6).lineTo(u+4,l.y+6).lineTo(u-3,l.y+16).lineTo(u+7,l.y+29).strokePath()
  }
  if(f.phase==='cracking')ink.fillStyle(0xffc562).fillRect(m-62,l.y-18,124*f.clock/f.limit,5)
 }
}
function hunt(s,o,t){
 const b=s.b,x=b.center.x,y=b.center.y,p=o.img,dist=Math.hypot(x-o.x,y-o.y+103)
 const change=(state,duration)=>{o.state=state;o.timer=t;o.span=duration;o.sx=p.x;o.sy=p.y}
 const u=clamp((t-o.timer)/(o.span||1),0,1)
 if(o.state==='wait'){
  p.x=o.x+clamp((x-o.x)*.16,-51,51);p.y=o.y-96+clamp((y-o.y)*.12,-45,16)+7*Math.sin(2*t)
  const pace=.94+.024*((o.l.i*5+s.z*3)%9)+.009*s.z
  if(dist<300+((o.l.i+s.z)*31)%106&&Math.abs(y-p.y)<198){
   o.tx=clamp(x+b.velocity.x*(.15+(o.l.i+s.z)%5*.055),o.x-285,o.x+285);o.ty=clamp(y+10,o.y-310,o.y-25)
   o.pace=pace;change('aim',[.85,.69,.55][s.idx]/pace)
  }
 }else if(o.state==='aim'){
  p.setTint(0xffb4a5);p.x=o.sx+Math.sin(t*40)*4;p.y=o.sy-12*u
  s.ink.lineStyle(2.5,0xff586b,.91).lineBetween(p.x,p.y,o.tx,o.ty).strokeCircle(o.tx,o.ty,24-u*16)
  if(u>=1)change('strike',.34/o.pace)
 }else if(o.state==='strike'){
  p.x=o.sx+(o.tx-o.sx)*u;p.y=o.sy+(o.ty-o.sy)*u
  if(u>=1)change('tired',1/o.pace)
 }else if(o.state==='tired'){
  p.setTint(0x9887bd);if(u>=1)change('return',.93/o.pace)
 }else{
  const v=u*u*(3-2*u)
  p.x=o.sx+(o.x-o.sx)*v;p.y=o.sy+(o.y-103-o.sy)*v-67*Math.sin(u*Math.PI)
  if(u>=1){p.clearTint();change('wait',0)}
 }
 o.aura.setPosition(p.x,p.y).setAlpha(o.state==='aim'?.91:.39);p.angle=o.state==='tired'?27:Math.sin(t*5)*6
 return o.state!=='tired'&&o.state!=='return'
}