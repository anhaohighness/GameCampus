// Each attack uses the same space for its warning and hit test.
// Commit the tier on windup. A hit in midair never retargets the attack.
const bossTier=(z,hp)=>z===2?(hp<=1?2:hp<=3?1:0):hp<=2?2:hp<=4?1:0
function aimBlade(s){
 const x=Number(!!held.right)-Number(!!held.left)||stickAxis
 const y=Number(!!held.south)-Number(!!held.north)||stickY
 if(Math.hypot(x,y)>.15)s.aim=Math.round(Math.atan2(y,x)/(Math.PI/4))*Math.PI/4
}
function chargeDrag(s){
 if(!s.casting)return 1
 const f=Math.min(1,s.charge/.48)
 return 1-.66*f*f*(3-2*f)
}
function groundCrest(s,x,y,dir,hue,amount){
 const g=s.mark
 g.fillStyle(hue,.22).fillEllipse(x,y-9,103,31)
 for(let j=0;j<6;j++){
  const xx=x-dir*j*10,h=54-8*j
  g.fillStyle(j%2?0xffefbe:hue,.95).fillTriangle(xx-12,y,xx+dir*14,y-h,xx+12,y)
 }
 if(Math.abs(s.b.center.x-x+dir*15)<43&&s.b.bottom>y-50&&s.b.top<y+12)hurt(s,amount)
}
function targetColumn(s,x,y,f,color,amount){
 const g=s.mark
 if(f<0||f>1)return
 if(f<.72){
  const v=f/.72
  g.fillStyle(color,.10+.09*v).fillRect(x-39,y-214,78,214)
  g.lineStyle(3,0xff907c,1).strokeEllipse(x,y-2,88,16)
  for(const d of [-1,1])g.fillStyle(color,.99).fillTriangle(x+d*(65-v*25),y-9,x+d*(65-v*25),y-35,x+d*(48-v*25),y-22)
 }else{
  const h=182*Math.sin((f-.72)/.28*Math.PI)
  for(let i=-2;i<=2;i++)g.fillStyle(i%2?0xffdfbe:color,.9).fillTriangle(x+i*14-10,y,x+i*17,y-h*(1-.15*Math.abs(i)),x+i*14+10,y)
  if(Math.abs(s.b.center.x-x)<45&&s.b.bottom>y-h+5&&s.b.top<y)hurt(s,amount)
 }
}
function bossAct(s,a){
 const p=a.img,g=s.mark,b=s.b,t=a.age,side=b.center.x>p.x?1:-1
 if(a.patternRound!==a.round){
  a.patternRound=a.round;a.tier=bossTier(s.z,a.life);a.jet=null
  if(a.tier!==a.previousTier){
   a.previousTier=a.tier
   if(a.tier){burst(s,p.x,p.y,25,0xffb779);fx(196,490,.4)}
  }
 }
 const tier=a.tier
 if(s.z===2){
  const low=a.mode==='rest',dive=a.mode==='dive'
  const f=clamp((a.clock-2.1)/.48,0,1)
  p.angle=dive?Math.sign(a.aim-a.origin)*32*Math.sin(f*Math.PI):low?side*(6+tier*4):side*Math.sin(t*5)*8
  if(low)p.y+=4*Math.sin(t*6)-tier*3
  else{
   p.displayWidth+=tier*14+10*Math.cos(t*14)
   if(dive)for(let i=1;i<8;i++){
    const r=Math.max(0,f-.043*i)
    g.fillStyle(0xffb673,.56-i*.06).fillCircle(a.origin+(a.aim-a.origin)*r,a.top+(433-a.top)*r,17-i*2)
   }
  }
  for(let i=0;i<tier;i++){
   const u=a.clock-2.98-i*.99
   if(u>=-.72&&u<0)g.lineStyle(3,0xff986b,.9).strokeEllipse(a.aim,466,44+(-u)*181,18)
   if(u>=0&&u<1.2)for(const d of [-1,1])groundCrest(s,a.aim+u*d*475,473,d,0xff8158,10)
  }
  if(tier&&low&&a.clock<4.2)$('clue').textContent=tr('跃过火羽 · 落地反击','Leap the embers · Strike on landing')
  return
 }
 const ice=s.z===9
 const span=(ice?3.86:4.32)-(a.life<=2?.61:0),u=a.clock/span
 const load=clamp((u-.38)/.22,0,1),release=clamp((u-.6)/.18,0,1)
 const tension=Math.sin(Math.PI*(load+release)*.5)
 p.setFlipX(side<0)
 if(!ice){
  const slam=Math.sin(Math.PI*release)
  p.angle=side*(-(12+tier*6)*tension+12*slam+2*Math.sin(t*6))
  p.displayHeight+=17*tension-24*slam-tier*6
  p.displayWidth+=18*slam+tier*9
  p.y+=10*slam-11*tension
  if(a.aim!=null&&tier){
   const edge=a.dir>0?1323:470
   if(u<.71)g.lineStyle(3,0x85f9f2,.92).strokeEllipse(edge,461,79,54+8*Math.sin(t*12))
   else groundCrest(s,edge-a.dir*(u-.71)*2130,473,-a.dir,0x58e5ea,12)
   if(tier===2)targetColumn(s,a.aim,473,(u-.42)/.46,0x62efff,14)
  }
  $('clue').textContent=[tr('举钳 · 跃过浪头','Claw raised · Jump'),tr('回潮 · 留意身后','Undertow · Watch behind'),tr('喷泉锁定 · 先横移','Geyser · Sidestep')][tier]
 }else{
  const tilt=Math.sin(5*t)*.12+side*.18*tension
  p.rotation=tilt
  p.displayWidth+=tier*8-22*tension
  p.displayHeight+=15*tension+6*Math.sin(t*8)
  for(const d of [-1,1]){
   g.lineStyle(1.7,0xc7efff,.64).lineBetween(p.x+55*d,p.y-32,p.x+135*d+Math.sin(t*4)*28,0)
   const bend=44+23*Math.sin(8*t+d)+tier*10
   g.lineStyle(4,0x94d7ff,.8).beginPath().moveTo(p.x+50*d,p.y-9).lineTo(p.x+96*d,p.y-bend).lineTo(p.x+125*d,p.y+14-bend*.42).strokePath()
  }
  if(tier&&a.aim!=null){
   const xx=a.aim+(a.aim>900?-155:155)
   if(u<.71)g.lineStyle(3,0xffa38f).strokeEllipse(xx,465,78,16).lineBetween(xx,150,xx,461)
   else if(u<.93){
    const yy=111+426*(u-.71)/.22
    g.fillStyle(0xadfaff).fillTriangle(xx-31,yy-111,xx+31,yy-111,xx,yy)
    if(Math.abs(b.center.x-xx)<44&&b.bottom>yy-94&&b.top<yy)hurt(s,15)
   }
   if(tier===2){
    const dir=a.dir,origin=dir>0?475:1322
    if(u<.78)g.lineStyle(2,0xff8888,.9).lineBetween(471,439,1325,439)
    else groundCrest(s,origin+dir*(u-.78)*4050,473,dir,0xc5c5ff,11)
   }
  }
  $('clue').textContent=[tr('引开冰柱','Bait the ice'),tr('双落冰 · 看清退路','Twin ice · Leave a way out'),tr('落冰接冰梭 · 起跳','Ice sweep · Jump')][tier]
 }
}
function moonAct(s,a,phase,sx,sy,t){
 const g=s.haloInk
 const bow=clamp((1.03-a.wait)/1.03,0,1)
 const recoil=clamp((a.recoilUntil-a.age)/.5,0,1)||0
 a.mask.y+=bow*24+phase*7-recoil*41
 a.mask.rotation+=.12*bow-.15*recoil+Math.sin(t*1.3)*.018*phase
 a.mask.setScale(1+.035*phase+.03*bow,1-.055*bow+.05*recoil)
 if(phase===2)for(const d of [-1,1]){
  const r=221+Math.cos(t*2)*9,dir=d===1?0:Math.PI
  g.lineStyle(3,0xffce89,.8).beginPath().arc(sx,sy,r,dir-.78,dir+.78).strokePath()
  for(let i=0;i<7;i++){
   const angle=dir+Math.sin(t*.94+i*.63)*.74
   g.fillStyle(0xffefba).fillCircle(sx+Math.cos(angle)*r,sy+Math.sin(angle)*r,4)
  }
 }
 if(a.thorn){
  targetColumn(s,a.thorn.x,547,(a.age-a.thorn.start)/1.35,0xff698c,11)
  if(a.age-a.thorn.start>1.35)a.thorn=null
 }
}
