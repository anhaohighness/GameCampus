// Three silhouettes share a telegraph, but never the same attack path.
function populate(s){
 const c=s.c,z=s.z||s.idx*4
 s.pack=[];s.creatures=s.add.graphics().setDepth(9)
 if(preview)return campaign?campaignEnemies(s):undefined
 const avoid=new Set()
 for(const q of c.choirs||[])for(const l of q.bells)avoid.add(l.i)
 for(const list of [c.cracks,c.plates,c.orbs,c.wind])for(const i of list||[])avoid.add(i)
 for(const f of s.fragile)avoid.add(f.l.i)
 for(const q of s.gates)if(q.i!=null)avoid.add(q.i)
 for(const a of s.rings){avoid.add(a.i);avoid.add(a.i+1)}
 for(const [i,l] of c.path.entries())if(l.tag==='bat')avoid.add(i)
 let last=-8
 for(const l of c.path){
  const i=l.i,prev=c.path[i-1],next=c.path[i+1]
  const chosen=!s.z&&[[4,11,14],[4,8,17],[6,8,16]][s.idx].includes(i)
  if(!chosen&&(i<2||!next||next.tag==='end'||l.tag||!z||z===guardian||avoid.has(i)||i-last<2||
   prev.tag==='lamp'||next.tag==='lamp'||prev.tag==='bat'||next.tag==='bat'||c.wind?.includes(i+1)))continue
  const seed=(i*19+z*23)%37
  const kind=chosen?(s.pack.length+s.idx)%3:z===1?0:z===2?s.pack.length%2:(s.pack.length+z)%3
  const speed=.84+Math.min(z,12)*.019+seed*.007
  const x=l.x+l.w/2,y=l.y-[24,121,44][kind]
  s.pack.push({i,l,kind,x,y,px:x,py:y,speed,seed,reach:[330,422,530][kind]+seed*2,
   aura:glow(s,x,y,127,[0xff9c5b,0xb482ff,0xff527b][kind],.48).setDepth(6)})
  last=i
 }
}
function resetPack(s){
 for(const m of s.pack){
  m.px=m.x;m.py=m.y;m.phase='watch';m.timer=0;m.bolt=null;m.cycle=0;m.v=0
 }
}
function drawEnemy(g,m,t){
 const {kind,px:x,py:y}=m,dir=m.face
 const lit=m.phase==='mark'?0xfff8ac:m.phase==='rest'?0x687793:[0xffa352,0x9cdeff,0xff6a94][kind]
 const dark=0x161636
 m.aura.setPosition(x,y).setAlpha(m.phase==='mark'?.81:.39)
 if(kind===0){
  // Beetle, hinged carapace and a lance.
  for(let i=-1;i<=1;i++)g.lineStyle(4,lit).lineBetween(x+14*i,y+6,x+24*i+5*Math.sin(t*15+i),y+21)
  g.fillStyle(dark).fillEllipse(x,y,73,40).lineStyle(2,lit).strokeEllipse(x,y,73,40)
  g.fillStyle(lit).fillTriangle(x+dir*24,y,x+dir*53,y-22,x+dir*32,y+5)
  for(let k=-1;k<=1;k++)g.lineStyle(3,lit).lineBetween(x+k*11,y-17,x+k*11-dir*6,y-3)
 }else if(kind===1){
  // Needlewing, a narrow abdomen and two pairs of folding wings.
  const beat=18*Math.sin(t*23*m.speed)
  for(const d of [-1,1]){
   g.fillStyle(lit,.73).fillTriangle(x,y,x+d*52,y-24+beat,x+d*30,y+2)
   g.fillStyle(0x7c6bcc,.9).fillTriangle(x,y,x+d*28,y+2,x+d*34,y+28-beat*.5)
  }
  g.fillStyle(dark).fillEllipse(x,y,28,43).lineStyle(2,lit).strokeEllipse(x,y,28,43)
  g.fillStyle(lit).fillTriangle(x-5,y+14,x,y+37,x+5,y+14)
 }else{
  g.lineStyle(6,0x7dc0ad).lineBetween(m.x,m.y+44,x,y)
  for(let k=0;k<7;k++){
   const a=k*2*Math.PI/7+t*.77
   const r=m.phase==='mark'?32:23
   g.fillStyle(lit,.84).fillCircle(x+r*Math.cos(a),y+r*Math.sin(a),10)
  }
  g.fillStyle(dark).fillCircle(x,y,21)
 }
 g.fillStyle(0xfff9ab).fillCircle(x+dir*(kind?6:21),y-3,5)
}
function creatures(s,t,dt){
 const b=s.b,x=b.center.x,y=b.center.y,g=s.creatures
 g.clear()
 for(const m of s.pack){
  if(m.gone||Math.abs(x-m.x)>1150)continue
  const {kind:k,seed,speed:u,l}=m
  const change=(phase,span)=>{
   m.phase=phase;m.timer=m.span=span;m.sx=m.px;m.sy=m.py
  }
  const d=Math.hypot(m.px-x,m.py-y)
  if(d<485&&!m.taught&&!s.idx&&!s.z&&m.kind===0){
   m.taught=true;s.tip(pulseKey()+tr(' 蓄力变金，松手击退前方甲虫',' · Hold until gold, then release.'),2700)
  }
  m.timer-=dt
  const a=1-clamp(m.timer/(m.span||1),0,1)
  if(m.phase==='watch'){
   m.face=x<m.px?-1:1
   const beat=t*u+seed
   m.px=m.x+(k===0?l.w*.26*Math.sin(beat*2):k===1?65*Math.cos(beat*2.3):7*Math.sin(beat))
   m.py=m.y+(k===1?55*Math.sin(beat*3.25):k===2?6*Math.cos(beat*2):0)
   if(d<m.reach&&Math.abs(y-m.py)<275){
    m.cycle++
    const predict=.18+(seed%6)*.048
    m.tx=clamp(x+b.velocity.x*predict,m.x-320,m.x+320)
    m.ty=clamp(y+b.velocity.y*.12,144,l.y-22)
    if(!k){m.tx=m.x+m.face*(l.w*.46);m.ty=m.y}
    change('mark',(.61+.08*(m.cycle%3))/u)
   }
  }else if(m.phase==='mark'){
   g.lineStyle(2,0xff775d,.8).lineBetween(m.px,m.py,m.tx,m.ty).strokeCircle(m.tx,m.ty,24-12*a)
   if(a>=1){
    if(k===2){
     const v=Math.atan2(m.ty-m.py,m.tx-m.px)
     m.bolt={x:m.px,y:m.py,vx:Math.cos(v)*363*u,vy:Math.sin(v)*363*u,life:1.25}
     change('rest',1.35)
    }else change('lunge',(k?.46:.35)/u)
   }
  }else if(m.phase==='lunge'){
   const f=k?a*a:a*(2-a)
   m.px=m.sx+(m.tx-m.sx)*f;m.py=m.sy+(m.ty-m.sy)*f+(k?64*Math.sin(Math.PI*f):0)
   if(a>=1)change('rest',.64/u)
  }else if(m.phase==='rest'){
   if(a>=1)change('return',.67/u)
  }else{
   const f=a*a*(3-2*a)
   m.px=m.sx+(m.x-m.sx)*f;m.py=m.sy+(m.y-m.sy)*f
   if(a>=1)change('watch',0)
  }
  if(m.bolt){
   const p=m.bolt;p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt
   const dist=Math.hypot(p.x-x,p.y-y)
   g.fillStyle(0xff5275).fillCircle(p.x,p.y,13).fillStyle(0xffeda7).fillCircle(p.x,p.y,7)
   if(p.life<0||s.dashing>0&&dist<40)m.bolt=null
   else if(dist<31){hurt(s);return}
  }
  if(d<46&&(s.dashing>0||b.velocity.y>50&&y<m.py-12)){
   if(d<46&&s.dashing<=0)b.setVelocityY(-538)
   drop(s,m.px,m.py);m.gone=true;m.aura.visible=false;burst(s,m.px,m.py,17,0xffce85);fx(700,132,.24);s.extra=true;s.canDash=true
   continue
  }
  if(d<39&&m.phase!=='rest'&&m.phase!=='return'){hurt(s);return}
  drawEnemy(g,m,t)
 }
}
