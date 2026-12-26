'use strict'
const $=s=>document.getElementById(s),clamp=Phaser.Math.Clamp
function fit(){
 const scale=Math.min(innerWidth/1280,innerHeight/720),el=$('stage')
 el.style.left=(innerWidth-1280*scale)/2+'px'
 el.style.top=(innerHeight-720*scale)/2+'px'
 el.style.transform='scale('+scale+')'
}
addEventListener('resize',fit);fit()
const plans=[
 {bg:'forest',title:'在两条路中选一条。踩过薄苔或风叶，再去右侧的门。',
 guide:'上路薄苔只撑 0.76 秒　·　下路风叶会自动弹起',hint:'A / D 或拖动摇杆移动　·　空格或羽翼二段跳　·　R 重试',
 pads:[[0,485,258],[359,380,142],[610,270,88,'twig'],[538,512,229,'spring'],[843,376,128],[1072,448,208,'end']]},
 {bg:'cave',title:'从上方依次落到三个音台。第一音响起后，5.6 秒内奏完。',
 guide:'Ⅱ 随潮水横移　·　末音需要重落，等角色开始下坠',hint:'踩错或超时只重置乐句　·　落脚发声，无需按攻击键',
 pads:[[0,468,206],[297,375,170,'I'],[581,477,116,'II'],[865,322,94,'III'],[1084,435,196,'end']]},
 {bg:'dawn',title:'击破两只巡翼。星梭只沿面朝方向直射，错过要等冷却。',
 guide:'按住 F 或右下星梭 0.32 秒，瞄准后松开　·　冷却 2.4 秒',hint:'蓄力时准备起跳，空中也能射击　·　虚线是射程',
 pads:[[0,466,270],[390,382,136],[648,498,206],[909,331,106],[1088,403,192,'end']]}
]
let keys={},axis=0,shotHeld=false,gameScene,audioCtx,loose=true,dragId=null
function audioReady(){
 if(!audioCtx&&window.AudioContext)audioCtx=new AudioContext()
 if(audioCtx?.state==='suspended')audioCtx.resume().catch(()=>{})
}
function ping(f){
 if(!audioCtx)return
 let t=audioCtx.currentTime,a=audioCtx.createOscillator(),g=audioCtx.createGain()
 a.type='sine';a.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.073,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.55)
 a.connect(g);g.connect(audioCtx.destination);a.start();a.stop(t+.6)
}
function beginShot(){if(!gameScene||shotHeld||gameScene.won)return
 if(gameScene.cd>0){gameScene.note('星梭冷却中',.53);return}
 shotHeld=true;gameScene.charge=0
}
function releaseShot(){
 if(!shotHeld)return
 shotHeld=false;let s=gameScene
 if(s.charge<.32){s.note('蓄力不足　·　按住至金色刻度',1);s.charge=0;return}
 s.fire();s.charge=0
}
function resetInput(){
 keys={};dragId=null;axis=0;shotHeld=false;$('nub').style.transform='';$('shot').classList.remove('active');$('jump').classList.remove('active')
}
addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 audioReady();keys[e.code]=1
 if(!gameScene)return
 if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();gameScene.jumpBuffer=.14}
 if(e.code==='KeyF')beginShot()
 if(e.code==='KeyR')gameScene.loadRoom(gameScene.n)
 if(/^Digit[1-3]$/.test(e.code))gameScene.loadRoom(+e.code.slice(-1)-1)
})
addEventListener('keyup',e=>{keys[e.code]=0;if(e.code==='KeyF')releaseShot()})
addEventListener('blur',resetInput)
document.querySelectorAll('[data-room]').forEach(el=>el.onclick=()=>gameScene?.loadRoom(+el.dataset.room))
$('again').onclick=$('reset').onclick=()=>gameScene?.loadRoom(gameScene.n)
$('next').onclick=()=>gameScene?.loadRoom((gameScene.n+1)%3)
$('brake').onclick=()=>{loose=!loose;$('brake').textContent=loose?'滑行 57':'滑行 18';gameScene?.note(loose?'新版　·　全速松手约滑行 57 像素':'旧版　·　全速松手约滑行 18 像素',2)}
function drag(e){
 if(e.pointerId!==dragId)return
 const rect=$('stick').getBoundingClientRect()
 let dx=(e.clientX-rect.left-rect.width/2)*174/rect.width,dy=(e.clientY-rect.top-rect.height/2)*174/rect.height
 const k=Math.min(1,48/(Math.hypot(dx,dy)||1))
 dx*=k;dy*=k
 axis=Math.sign(dx)*clamp((Math.abs(dx)/48-.14)/.86,0,1)
 $('nub').style.transform='translate('+dx+'px,'+dy+'px)'
}
const stick=$('stick')
stick.onpointerdown=e=>{if(dragId!==null)return;e.preventDefault();audioReady();dragId=e.pointerId;stick.setPointerCapture(e.pointerId);drag(e)}
stick.onpointermove=drag
stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{if(dragId===e.pointerId){axis=0;dragId=null;$('nub').style.transform=''}}
for(const k of ['jump','shot']){
 const el=$(k);let id=null
 el.onpointerdown=e=>{
  if(id!=null)return
  e.preventDefault();audioReady();id=e.pointerId;el.setPointerCapture(id);el.classList.add('active')
  if(k==='jump')gameScene.jumpBuffer=.14
  else beginShot()
 }
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
  if(id!==e.pointerId)return
  id=null;el.classList.remove('active')
  if(k==='shot'){if(e.type==='pointerup')releaseShot();else shotHeld=false}
 }
}
class Field extends Phaser.Scene{
 preload(){for(const [name,url] of Object.entries(textures))this.load.image(name,url)}
 create(){gameScene=this;this.loadRoom(0)}
 loadRoom(n){
  this.children.removeAll(true);resetInput()
  const p=plans[n];Object.assign(this,{n,t:0,seq:0,windowLeft:0,won:false,route:'',fails:0,dt:0,shots:0,miss:0})
  $('complete').hidden=true
  document.querySelectorAll('[data-room]').forEach(b=>b.classList.toggle('on',+b.dataset.room===n))
  $('goal').textContent=p.title;$('guide').innerHTML=p.guide+'<em>'+p.hint+'</em>'
  this.add.image(640,360,p.bg).setDisplaySize(1280,720)
  this.add.rectangle(640,360,1280,720,0x041525,n===2?.39:.30)
  this.fog=this.add.graphics()
  this.blocks=p.pads.map(([x,y,w,tag],i)=>{
   const type=i%3
   const tile=this.add.image(x+w/2,y,'p'+type).setOrigin(.5,[.456,.413,.327][type]).setDisplaySize(w*1.065,clamp(w*.38,55,106))
   if(tag==='end')this.door=this.add.image(x+w/2,y+3,'portal').setDisplaySize(183,171).setOrigin(.5,1)
   const title=({I:'Ⅰ',II:'Ⅱ',III:'Ⅲ',twig:'薄 苔',spring:'风 叶'})[tag]
   const label=title?this.add.text(x+w/2,y-53,title,{fontFamily:'Georgia,Microsoft YaHei',fontSize:'23px',color:'#fff8ce',stroke:'#03233b',strokeThickness:5}).setOrigin(.5):null
   return {x,y,w,base:x,tag,tile,label}
  })
  this.targets=(n===2?[[332,420,35],[676,336,56]]:[]).map(([x,y,amp],i)=>({x,y,base:y,amp,i,img:this.add.image(x,y,'bat').setDisplaySize(85,56)}))
  this.g=this.add.graphics()
  this.hero=this.add.image(0,0,'m0').setOrigin(.5,.835)
  this.spawn()
 }
 spawn(){
  resetInput()
  Object.assign(this,{x:98,y:this.blocks[0].y,vx:0,vy:0,face:1,on:this.blocks[0],cd:0,coyote:.11,extra:true,charge:0,jumpBuffer:0,beam:null,seq:0,time:0,route:'',flash:0})
  for(const p of this.blocks){p.broken=false;p.fray=null;p.tile.setVisible(true)}
  for(const m of this.targets){m.dead=false;m.img.visible=true}
  this.note('',0)
 }
 note(s,n=1.4){$('message').textContent=s;this.tip=n}
 fire(){
  this.shots++;this.cd=2.4
  const start=this.x+this.face*10,y=this.y-35
  this.beam={x:start,y,end:start+this.face*310,t:.19}
  const hit=this.targets.filter(m=>!m.dead&&(m.x-start)*this.face>=0&&(m.x-start)*this.face<=310&&Math.abs(m.y-y)<=29).sort((a,b)=>Math.abs(a.x-start)-Math.abs(b.x-start))[0]
  if(hit){hit.dead=true;hit.img.visible=false;this.beam.end=hit.x;ping(1050);this.note('命中　·　'+this.targets.filter(m=>m.dead).length+' / 2')}
  else {this.miss++;ping(220);if(this.n===2)this.note('落空　·　瞄准发光的胸口')}
 }
 get open(){return this.n===0?!!this.route:this.n===1?this.seq===3:this.targets.every(m=>m.dead)}
 land(p,speed){
  if(p.tag==='twig'){this.route='薄苔';p.fray=.76;this.note('薄苔在碎裂，向右跳！')}
  if(p.tag==='spring'){this.route='风叶';this.vy=-892;this.on=null;this.coyote=0;this.note('顺着推力向右飞！');ping(620)}
  const k=['I','II','III'].indexOf(p.tag)
  if(k<0||this.seq===3)return
  if(k===0){this.seq=1;this.windowLeft=5.6;ping(440);this.note('第一音　·　等浮台靠近',.88)}
  else if(k===this.seq){
   if(k===2&&speed<245){this.note('落得太轻，在台上再跳一次');return}
   this.seq++;ping(k===1?554:659);this.note(this.seq===3?'三音齐鸣　·　月门已开':'第二音　·　跳向右上方',.9)
  }else if(k>this.seq){this.seq=0;this.note('错音　·　回到第一音')}
 }
 step(dt){
  this.t+=dt
  if((this.tip-=dt)<=0&&$('message').textContent)$('message').textContent=''
  this.cd=Math.max(0,this.cd-dt)
  if(this.beam&&(this.beam.t-=dt)<=0)this.beam=null
  if(shotHeld)this.charge=Math.min(1.2,this.charge+dt)
  if(this.seq&&this.seq<3&&(this.windowLeft-=dt)<=0){this.seq=0;this.windowLeft=0;this.note('潮声散了　·　回到第一音')}
  for(const m of this.targets){
   if(m.dead)continue
   m.y=m.base+m.amp*Math.sin(this.t*(m.i?2.7:1.86)+m.i)
   m.img.y=m.y;m.img.angle=Math.sin(4*this.t)*9
   if(Math.hypot(this.x-m.x,this.y-33-m.y)<42){this.fails++;this.spawn();this.note('碰到巡翼了　·　先瞄准再接近');return}
  }
  for(const p of this.blocks){
   if(p.tag==='II'){
    let nx=p.base+Math.sin(this.t*1.7)*84
    if(this.on===p)this.x+=nx-p.x
    p.x=nx
   }
   if(p.fray!=null&&(p.fray-=dt)<=0){
    p.broken=true;p.tile.visible=false
    if(this.on===p)this.on=null
   }
  }
  const right=keys.ArrowRight||keys.KeyD,left=keys.ArrowLeft||keys.KeyA
  const direction=right||left?Number(!!right)-Number(!!left):axis
  if(direction)this.face=Math.sign(direction)
  const reverse=this.vx*direction<0
  const accel=direction?(this.on?(reverse?1560:3100):1780):this.on?(loose?1170:3650):700
  const target=direction*365,prev=this.vx
  this.vx+=clamp(target-this.vx,-accel*dt,accel*dt)
  this.x=clamp(this.x+(prev+this.vx)*.5*dt,17,1263)
  if(this.on&&(this.x<this.on.x-4||this.x>this.on.x+this.on.w+4))this.on=null
  if(this.on){this.coyote=.105;this.extra=true}
  else this.coyote-=dt
  if(this.jumpBuffer>0&&(this.coyote>0||this.extra)){
   let extra=this.coyote<=0
   if(extra)this.extra=false
   this.vy=extra?-671:-715;this.on=null;this.coyote=0;this.jumpBuffer=0
  }
  this.jumpBuffer-=dt
  if(!this.on){
   const prevY=this.y
   this.vy=Math.min(965,this.vy+1770*dt);this.y+=this.vy*dt
   if(this.y<112){this.y=112;this.vy=Math.max(this.vy,0)}
   if(this.vy>0){
    for(const p of this.blocks){
     if(p.broken||this.x<p.x-4||this.x>p.x+p.w+4||prevY>p.y||this.y<p.y)continue
     this.y=p.y;this.on=p
     const speed=this.vy;this.vy=0;this.land(p,speed);break
    }
   }
  }
  if(this.y>757){this.fails++;this.spawn();this.note('从岸边重新起跳',.95);return}
  if(this.x>1040&&!this.open){
   this.x=1040;this.vx=Math.min(0,this.vx)
   this.note(['先踩薄苔或风叶','三音未齐','还有巡翼未击破'][this.n],1)
  }
  if(this.on?.tag==='end'&&this.x>=this.door.x-43&&this.open){
   this.won=true;resetInput();ping(880)
   $('report').textContent=(this.n===0?this.route+'路线':this.n===1?'三音用时 '+(5.6-this.windowLeft).toFixed(2)+' 秒':'发射 '+this.shots+' 次　·　落空 '+this.miss+' 次')+'　·　重试 '+this.fails+' 次'
   $('next').textContent=this.n===2?'回到第一间':'下一间'
   $('complete').hidden=false
  }
 }
 renderField(){
  const g=this.g.clear(),t=this.t
  for(let i=0;i<51;i++)g.fillStyle(0xffeeae,.5+.4*Math.sin(t*1.3+i)).fillCircle((i*367+t*8)%1280,100+(i*131)%492+9*Math.cos(i+t),1+i%3*.6)
  this.door.setAlpha(this.open?.98:.39)
  if(!this.open){
   g.lineStyle(3,0xfb976a,.76).lineBetween(1053,122,1053,579)
   for(let y=139;y<596;y+=74)g.lineStyle(1.5,0xffb37f).strokeCircle(1053,y,6)
  }
  for(const p of this.blocks){
   const x=p.x,y=p.y,w=p.w
   if(p.label)p.label.setVisible(!p.broken).setX(x+w*.5)
   if(p.broken)continue
   p.tile.x=x+w*.5
   const i=['I','II','III'].indexOf(p.tag)
   let color=p.tag==='twig'?0xffbe72:p.tag==='spring'?0x97ffcc:i>=0?(this.seq>i?0x7affed:this.seq===i?0xffde92:0x989fa9):0xa9e2dc
   g.lineStyle(p.tag&&p.tag!=='end'?4:1.4,color,.92).lineBetween(x,y,x+w,y)
   if(p.tag==='spring')for(let j=0;j<3;j++){
    const yy=y-6-9*j-3*Math.sin(t*6)
    g.lineStyle(2,color).beginPath().moveTo(x+94,yy).lineTo(x+115,yy-8).lineTo(x+136,yy).strokePath()
   }
   if(i>=0){
    const mx=x+w/2
    g.lineStyle(2,color,.88).strokeCircle(mx,y-53,23).lineBetween(mx,y-30,mx,y)
    if(i===1)for(let j=-3;j<=3;j++)g.fillStyle(color,.65).fillCircle(p.base+w/2+j*39,y+16,2)
   }
   if(p.fray>0)g.fillStyle(0xff835e).fillRect(x,y-7,w*p.fray/.76,6)
  }
  if(this.n===1&&this.seq>0&&this.seq<3){
   g.fillStyle(0x031122,.81).fillRoundedRect(401,201,478,12,5).fillStyle(0xfad67c).fillRoundedRect(404,204,472*this.windowLeft/5.6,6,3)
  }
  for(const m of this.targets)if(!m.dead){
   g.fillStyle(0xff726a).fillCircle(m.x,m.y,8).lineStyle(1.6,0xffde9d,.9).strokeCircle(m.x,m.y,17+Math.sin(t*6)*2)
  }
  const x=this.x,y=this.y
  const k=this.beam?5:!this.on?this.vy<0?3:4:Math.abs(this.vx)>15?1+Math.floor(t*11)%2:0
  this.hero.setTexture('m'+(k===5?3:k)).setDisplaySize(89,89).setFlipX(this.face<0).setPosition(x-this.face*7,y+1)
  if(this.on){
   const stop=this.vx*Math.abs(this.vx)/(2*(loose?1170:3650))
   g.fillStyle(0x081825,.52).fillEllipse(x,y+2,44,9)
   if(Math.abs(stop)>6){
    const end=x+stop
    g.lineStyle(1.8,0xffe196).lineBetween(x,y+9,end,y+9).fillStyle(0xffdf91).fillTriangle(end-5,y+15,end+5,y+15,end,y+8)
   }
  }
  if(shotHeld){
   let ready=this.charge>=.32
   const color=ready?0xffda80:0xacfff9
   for(let j=24;j<=318;j+=15)g.lineStyle(2,color,.9).lineBetween(x+this.face*j,y-35,x+this.face*(j+7),y-35)
   g.fillStyle(color).fillCircle(x+this.face*26,y-35,4+Math.min(this.charge,.32)*21)
  }
  const line=this.beam
  if(line){
   for(const [w,c] of [[21,0x61eaf6],[8,0xffd977],[3,0xffffff]])g.lineStyle(w,c,line.t*(w>10?1.7:5)).lineBetween(line.x,line.y,line.end,line.y)
  }
  const cooling=this.cd>0,charge=shotHeld?this.charge/.32:1
  $('sec').textContent=cooling?(Math.ceil(this.cd*10)/10).toFixed(1)+' s':shotHeld?charge>=1?'松开发射':'蓄力中':'可用'
  $('shot').querySelector('i').textContent=cooling?(Math.ceil(this.cd*10)/10).toFixed(1):''
  $('fill').style.width=100*(cooling?1-this.cd/2.4:Math.min(1,charge))+'%'
  $('fill').style.background=cooling?'#83afce':shotHeld?'#ffcf77':'#94f2dc'
  $('fine').textContent='蓄力 0.32 s　·　冷却 2.4 s'
 }
 update(now,ms){
  if(this.won)return
  this.dt+=Math.min(65,ms)/1000
  while(this.dt>=1/120&&!this.won){this.step(1/120);this.dt-=1/120}
  this.renderField()
 }
}
const game=new Phaser.Game({type:Phaser.AUTO,parent:'art',width:1280,height:720,banner:false,scene:[Field],audio:{noAudio:true}})

window.studyBlur=()=>{
 resetInput()
 if(audioCtx?.state==='running')audioCtx.suspend().catch(()=>{})
}
addEventListener('keydown',e=>{
 if((e.code==='F11'||e.code==='Enter'&&e.altKey)&&!e.repeat&&location.hostname==='star.local'&&window.chrome?.webview){
  e.preventDefault()
  window.chrome.webview.postMessage('fullscreen')
 }
})
