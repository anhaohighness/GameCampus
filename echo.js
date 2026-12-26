// Chapter I state is independent of the three legacy chapter slots.
const woodTitle=z=>woods[z][en?1:0]
const memoryCount=()=>count(data.memories)
const pulseKey=()=>touch?tr('波纹键','Ripple'): 'F'
function tune(which){
 if(bgm===tracks[which])return
 bgm.pause();bgm=tracks[which];bgm.currentTime=0
 if(started)sound()
}
function visit(z,cp=0,ongoing=false){
 if(!ongoing){data.woodTime=0;data.woodFalls=0;data.fullRun=z===0}
 data.zone=z
 launch(0,cp,true)
}
function atlas(exit){
 const chart=woods.map((row,i)=>{
  const side=i>guardian,k=i-14,done=side?data.memories&(1<<k):i<data.reach
  const open=side?data.reach>glades[k]:i<=data.reach
  const tag=side?'✦':String(i+1).padStart(2,'0')
  return '<button class="place '+(done?'cleared':'')+'" '+(open?'':'disabled')+' data-land="'+i+'"><i>'+tag+'</i>'+woodTitle(i)+(done?' ✓':'')+'</button>'
 }).join('')
 dialog(tr('月照林','Moonlit Wood'),'<span class="atlas">'+chart+'</span>',[[tr('返回','Return'),exit]],tr('选择地点重新出发　 ·　 记忆 ','Travel from a trailhead   ·   Memories ')+memoryCount()+' / 3',exit)
 document.querySelectorAll('.place').forEach(el=>el.onclick=()=>visit(+el.dataset.land))
}
function woodResult(s){
 const z=s.z,side=z>guardian,at=glades.indexOf(z)
 if(side)data.memories|=1<<(z-14)
 else data.reach=Math.max(data.reach,z+1)
 data.woodTime+=s.elapsed;data.woodFalls+=s.falls
 const after=side?glades[z-14]+1:z+1
 data.zone=after;data.checkpoint=0;save()
 const actions=[[tr('前往　','To   ')+woodTitle(after),()=>visit(after,0,true)]]
 if(at>=0)actions.push([tr('探寻记忆　','Seek   ')+woodTitle(14+at),()=>visit(14+at,0,true)])
 actions.push([tr('林间地图','Forest Map'),()=>atlas(()=>woodResultMenu()),''],[tr('返回主界面','Main Menu'),toHome])
 function woodResultMenu(){
  dialog(woodTitle(z),woods[z][en?6:5]+(side?tr('<br>守关战额外获得一片护心叶。','<br>One more leaf of health in the final battle.'):''),actions,
   tr('本段 ','Trail ')+timeLabel(s.elapsed)+tr('　·　累计 ','   ·   Journey ')+timeLabel(data.woodTime)+tr('　·　记忆 ','   ·   Memories ')+memoryCount()+' / 3',toHome)
 }
 woodResultMenu()
}
function resetWood(s){
 s.pulse=0;s.rest=0;s.haloInk?.clear()
 for(const q of s.c.choirs||[])q.played=q.bells[0].i<s.cp?q.code.length:0
 if(s.stag){
  const a=s.stag
  for(const p of a.shots)p.img.destroy()
  Object.assign(a,{shots:[],life:6,hearts:3+memoryCount(),turn:0,wait:2.5,inv:0,age:0})
  a.mask.visible=true;a.aura.visible=true
 }
}
function setupWood(s){
 const c=s.c
 s.haloInk=s.add.graphics().setDepth(12)
 s.chimes=[]
 s.bg.setTint(c.hue)
 const mist=s.add.graphics().setDepth(1).setScrollFactor(0)
 const dusk=c.bg==='cave'?0x74ffff:0xffde9f
 // Concentric etched arcs and pendants silhouetted against each sky.
 const X=270+(s.z*317)%730,Y=180+(s.z*37)%100
 for(const r of [98,105,173,177])mist.lineStyle(1,dusk,.25).strokeCircle(X,Y,r)
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,px=X+Math.sin(a)*173,py=Y+Math.cos(a)*173
  mist.fillStyle(dusk,.54).fillCircle(px,py,i%3?1.7:4)
 }
 for(const q of c.choirs){
  for(const [j,l] of q.bells.entries()){
   const x=l.x+l.w/2,y=l.y-80,col=[0xffc870,0x76fbef,0xe5a5ff][j]
   const art=s.add.graphics().setDepth(7)
   art.fillStyle(0x081b30,.9).fillCircle(x,y,32).lineStyle(2,col).strokeCircle(x,y,31).strokeCircle(x,y,36)
   for(let k=0;k<=j;k++)art.fillStyle(col).fillCircle(x+16*(k-j/2),y+45,4)
   s.add.text(x,y,['I','II','III'][j],{fontFamily:'cinzel, Georgia',fontSize:'28px',color:'#fff0c0'}).setOrigin(.5).setDepth(9)
   s.chimes.push({x,y,l,j,q,radiance:glow(s,x,y,155,col,.37).setDepth(8)})
  }
 }
 for(const i of c.orbs){
  const l=c.path[i]
  l.core=mote(s,l.x+l.w*.65,l.y-102,100,0xff6348).setDepth(8)
  l.open=false
 }
 if(s.z===guardian)makeStag(s)
}
function ward(s,x,color){
 const g=s.haloInk
 g.lineStyle(24,color,.13).lineBetween(x,0,x,720).lineStyle(2,color).lineBetween(x,0,x,720)
 for(let y=0;y<740;y+=66)g.strokeCircle(x,y+(s.elapsed/32)%66,7)
 if(s.b.center.x>x-24&&s.b.center.x<x+65){
  const vy=s.b.velocity.y;s.b.reset(x-25,s.b.center.y);s.b.setVelocity(0,vy)
 }
}
function resonate(s,dt){
 const b=s.b,x=b.center.x,y=b.center.y
 s.pulse-=dt;s.rest-=dt
 const fire=pressed.pulse&&s.rest<=0
 if(fire){
  s.pulse=.38;s.rest=.72;fx(350,860,.32,.05)
  burst(s,x,y,14,0xaafff0,152)
  for(const o of s.objects)if(!o.gone&&o.tag==='bat'&&Math.hypot(x-o.img.x,y-o.img.y)<197){
   o.gone=true;o.img.destroy();o.aura.destroy();burst(s,o.x,o.y-80,17,0x98ffe9)
  }
 }
 $('pulse').classList.toggle('ready',s.rest<=0)
 return fire
}
function echoes(s,t,dt){
 const b=s.b,x=b.center.x,y=b.center.y,g=s.haloInk
 g.clear()
 const fire=resonate(s,dt)
 if(s.pulse>0)g.lineStyle(4,0x9bfffa,s.pulse*2).strokeCircle(x,y,198-205*s.pulse).lineStyle(2,0xffe6b7,s.pulse).strokeCircle(x,y,190)
 let clue=''
 for(const w of s.winds){
  if(!w.ridden&&x>w.left-385&&x<w.right+90){
   ward(s,w.right-15,0x68efff)
   clue=tr('按住跳跃　·　乘风穿过青幕','Hold jump to lift the veil')
  }
 }
 for(const q of s.c.choirs){
  if(x<q.bells[0].x-550||x>q.end+75||q.played===q.code.length)continue
  const found=s.chimes.find(k=>k.q===q&&Math.abs(x-k.x)<116&&Math.abs(b.bottom-k.l.y)<32)
  if(fire){
   if(!found)s.tip(tr('落在石钟下方的平台，再按 ','Land on a bell ledge, then press ')+pulseKey())
   else if(+q.code[q.played]===found.j+1){
    q.played++;burst(s,found.x,found.y,21,0xffdd87)
    const hz=[440,554,659][found.j];fx(hz,hz,1,.08,.09)
    if(q.played===q.code.length){bell();s.tip(tr('和弦已成　·　通路开启','The chord rings true. The way is clear.'))}
   }else{q.played=0;fx(220,98,.44);s.tip(tr('音序错了，从第一音再来','A false note. Begin the sequence again.'))}
  }
  if(q.played<q.code.length){
   clue=pulseKey()+'   '+q.code.split('').map((v,i)=>i<q.played?'✓':i===q.played?'〔'+['I','II','III'][v-1]+'〕':['I','II','III'][v-1]).join('  ')
   ward(s,q.end,0xefa2fc)
   if(!q.taught){q.taught=true;s.tip(tr('依上方顺序，站到对应石钟下按 ','Stand at each bell in the order above. Press ')+pulseKey(),5000)}
  }
 }
 for(const k of s.chimes)k.radiance.alpha=+k.q.code[k.q.played]===k.j+1?.74+.2*Math.sin(t*6):.23
 for(const i of s.c.orbs){
  const l=s.c.path[i],p=l.core
  if(l.open||Math.abs(p.x-x)>940)continue
  p.y=l.y-105+Math.sin(t*3)*22
  g.lineStyle(2,0xffba6c,.85).strokeCircle(p.x,p.y,33+Math.cos(4*t)*4)
  if(s.pulse>0&&Math.hypot(p.x-x,p.y-y)<201){
   l.open=true;p.visible=false;burst(s,p.x,p.y,25,0xffbf5d);bell()
  }else{
   ward(s,p.x+55,0xff7557)
   if(x>p.x-390&&x<p.x+80)clue=pulseKey()+tr('　震碎火种','   Break the ember')
  }
 }
 if(s.stag)clue=keeperFight(s,t,dt)
 if($('clue').textContent!==clue)$('clue').textContent=clue
}

function woodHelp(z){
 if(z===guardian)return tr('守月之鹿　·　靠近的金光用回响反弹，跳过红刺','Moon Keeper   ·   Echo near gold. Leap over red.')
 if(z===1)return pulseKey()+tr(' 释放回响　·　站到石钟下，依次敲响',' to echo. Stand at the bells and play the sequence.')
 if(z===2)return tr('裂台变红前起跳，回响也能震散刺蝠','Jump before the ledge breaks. Echo repels bats.')
 if(z===5||z===15)return tr('风井里按住跳跃，借风向上','Hold jump in the blue current to rise.')
 return woodTitle(z)+'　·　'+pulseKey()+tr(' 释放回响',' for Echo')
}
