'use strict'
const $=id=>document.getElementById(id),show=(id,v)=>$(id).hidden=!v
const clamp=Phaser.Math.Clamp,rand=Phaser.Math.FloatBetween
const fit=()=>{$('stage').style.transform='scale('+Math.min(innerWidth/1280,innerHeight/720)+') translate(-50%,-50%)'}
fit();window.addEventListener('resize',fit)
const data={zone:0,reach:0,memories:0,woodFalls:0,woodTime:0,fullRun:true,unlocked:0,active:-1,checkpoint:0,seeds:[0,0,0],best:[0,0,0],muted:false}
const saveKey=campaign?'lumentide-campaign-v2':profile==='phase1'?'lumentide-phase1-preview1':profile==='relay'?'lumentide-relay-preview1':'lumentide1'
let persistent=true
try{Object.assign(data,JSON.parse(localStorage.getItem(saveKey)||'{}'))}catch{persistent=false}
if(preview){restorePreview();data.feather=!!data.feather||profile==='relay'}
if(data.feather==null)data.feather=!!(data.reach||data.zone||data.unlocked||data.checkpoint||data.active>=0)
if(!data.forestVersion){data.best[0]=0;data.forestVersion=1}
function save(){try{localStorage.setItem(saveKey,JSON.stringify(data))}catch{persistent=false}}
const count=n=>(n&1)+((n>>1)&1)+((n>>2)&1),total=()=>data.seeds.reduce((v,n)=>v+count(n),0)
const timeLabel=ms=>Math.floor(ms/60000)+'′'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'″'
const filigree=document.querySelector('.filigree').outerHTML
let touch=matchMedia('(pointer:coarse)').matches
let state='boot',level=null,game,primary,back,held={},pressed={},ctx,started=false
const tracks=[score,...suite].map((url,i)=>{const a=new Audio(url);a.loop=true;a.volume=[.82,.84,.57,.72][i];return a})
let bgm=tracks[0]
/*LANG*/
function sound(){
 if(state==='stopped')return
 if(data.muted||document.hidden){bgm.pause();return}
 started=true
 if(bgm.paused)bgm.play().catch(()=>{})
 try{ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume()}catch{}
}
function fx(f,end,len=.18,vol=.047,delay=0,type='sine'){
 if(!ctx||data.muted||document.hidden)return
 const a=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay
 a.type=type;a.frequency.setValueAtTime(f,t);a.frequency.exponentialRampToValueAtTime(end,t+len)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 a.connect(g);g.connect(ctx.destination);a.start(t);a.stop(t+len)
}
function bell(){fx(880,882,1,.055);fx(1320,1318,1.2,.035,.09);fx(1760,1764,1.25,.026,.2)}
function icon(){$('audio').firstElementChild.innerHTML='<use href="#'+(data.muted?'silent':'sound')+'"/>'}
icon()
$('audio').onclick=()=>{data.muted=!data.muted;icon();save();sound()}
if(!document.documentElement.requestFullscreen||/; wv\)/.test(navigator.userAgent))show('expand',false)
$('expand').onclick=async()=>{if(desktop){window.chrome.webview.postMessage('fullscreen');return}try{if(document.fullscreenElement)await document.exitFullscreen();else{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}}catch{}}
bindStick()
function clearKeys(){releaseStick();if(level)level.casting=false;held={};pressed={};document.querySelectorAll('.held').forEach(x=>x.classList.remove('held'))}
const keymap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',Space:'jump',KeyW:'jump',KeyQ:'wing',KeyF:'pulse',KeyE:'hook',KeyX:'dash',ShiftLeft:'dash',ShiftRight:'dash'}
if(campaign)Object.assign(keymap,{KeyW:'north',KeyS:'south',ArrowDown:'south'})
function push(k){if(!held[k])pressed[k]=true;held[k]=true;$(k)?.classList.add('held')}
function lift(k){held[k]=false;$(k)?.classList.remove('held')}
addEventListener('keydown',e=>{
 if(state==='stopped'){if(!e.repeat&&e.code==='Enter')primary?.();return}
 if((e.code==='F11'||(e.altKey&&e.code==='Enter'))&&desktop){e.preventDefault();if(!e.repeat)$('expand').click();return}
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(keymap[e.code]||e.code==='Enter')e.preventDefault()
 if(e.repeat)return
 if(touch&&keymap[e.code]){touch=false;show('pad',false);if(state==='play'&&level.b.x<480)level.seen.delete(0)}
 if(e.code==='KeyL'&&(state==='home'||state==='play')){$('language').click();return}
 if(e.code==='Escape'||e.code==='KeyP'){goBack();return}
 if(e.code==='KeyM'){$('audio').click();return}
 if(state==='play'){
  if(keymap[e.code])push(keymap[e.code])
  if(e.code==='KeyR')level.revive(true)
 }else if(e.code==='Enter'||e.code==='Space')primary?.()
})
addEventListener('keyup',e=>{if(keymap[e.code])lift(keymap[e.code])})
document.querySelectorAll('[data-act]').forEach(el=>{
 const k=el.dataset.act
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);push(k)}
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>lift(k)
})
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touch=true;show('pad',true)}if(!e.target.closest('#audio'))sound()})
addEventListener('contextmenu',e=>e.preventDefault())
addEventListener('blur',()=>{clearKeys();if(state==='play')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){bgm.pause();if(state==='play')pause()}else if(started)sound()})
function goBack(){
 if(state==='play')pause()
 else if(state==='home')confirmQuit(home)
 else if(state==='stopped')return false
 else back?.()
 return true
}
window.mobileBack=goBack
function ui(next){
 state=next;clearKeys();back=primary=null
 show('boot',false);show('home',state==='home');show('veil',state==='modal')
 show('tools',state==='home'||state==='play');show('hud',state==='play')
 show('pause',state==='play');show('pad',touch)
}
function dialog(title,detail,buttons,small='',cancel){
 ui('modal')
 $('dialog').innerHTML=filigree+'<h2>'+title+'</h2>'+(small?'<small>'+small+'</small>':'')+(detail?'<p>'+detail+'</p>':'')
 buttons.forEach(([text,action,style],i)=>{
  let b=document.createElement('button');b.innerHTML=text;b.className=style??(i?'':'primary')
  b.disabled=!action;b.onclick=()=>{sound();action()};$('dialog').appendChild(b)
 })
 primary=buttons[0][1];back=cancel||buttons.at(-1)[1]
}
function home(){
 tune(0);ui('home')
 const active=data.active>=0
 $('play').textContent=caption()
 primary=$('play').onclick=()=>preview?previewStart(active?data.zone:campaign?0:previewOrder[0],active?data.checkpoint:0,!!(active&&data.duel)):launch(active?data.active:0,active?data.checkpoint:0,active,!!(active&&data.duel))
}
function toHome(){if(preview&&level&&!level.loggedEnd)logPreview(level,'run_end',{reason:'home'});ui('switch');level.scene.start('Title')}
$('chapters').onclick=()=>{
 if(preview)return previewSelect(home)
 const list=chapters.map((c,i)=>[('0'+(i+1))+'　'+c.name+'<span>'+(i>data.unlocked?tr('未开启','Locked'):(data.best[i]?timeLabel(data.best[i])+'　':'')+count(data.seeds[i])+' / 3')+'</span>',i>data.unlocked?null:i===0?()=>atlas(()=>$('chapters').onclick()):()=>launch(i,0),'select'])
 dialog(tr('林间足迹','Chapters'),'', [...list,[tr('返回','Return'),home,'']],tr('萤火　','Fireflies  ')+total()+tr(' / 9　 ·　 从章节起点重游',' / 9   ·   Restart a chapter'))
}
$('help').onclick=help
function launch(i,cp,keepZone=false,practice=false){
 if(preview&&level?.c&&level.leaving<=0&&!level.loggedEnd)logPreview(level,'run_end',{reason:'switch'})
 const trial=!!(practice&&!i&&wardens[data.zone]);data.duel=trial||!!(campaign&&practice&&data.zone===guardian)
 if(campaign&&data.duel)data.lantern=null
 if(keepZone&&!i&&cp)data.fullRun=false
 if(!keepZone||i){data.zone=0;data.woodTime=0;data.woodFalls=0;data.fullRun=true}
 const z=i?0:data.zone
 tune(campaign?(z===guardian&&data.duel?2:storyBook[data.stage][1]%2):preview?(z===guardian?2:regionOf(z,i)%2):regions[regionOf(z,i)].music)
 sound();ui('switch')
 data.active=i;data.checkpoint=cp;save()
 game.scene.getScenes(true)[0].scene.start('Trail',{i,cp:trial?0:cp,z,trial})
}
$('pause').onclick=()=>pause()
function showControls(){
 const rows=touch?[
  ['移动','拖动左侧摇杆，推得越远跑得越快','Move','Drag the left stick to change speed.'],
  ['跳跃','轻点羽翼。取得轻羽后，空中再点一次','Jump','Tap the feather. Tap again after unlocking it.'],
  ['攻击','长按扇刃至金色再松手，点按可敲钟','Attack','Hold until gold and release. Tap to ring bells.'],
  ['摆荡','按住星环，变青后松手，再按跳跃','Swing','Hold the ring. Release on blue before jumping.'],
  ['暂停','轻点右上角暂停，可返回主界面或退出','Pause','Tap Pause to return home or quit.']
 ]:[
  ['移动','A / D 或左右方向键','Move','A / D or arrow keys'],
  ['跳跃','空格。取得轻羽后，空中再按一次','Jump','Space. Press again after unlocking Feather.'],
  ['攻击','长按 F 至金色再松手，轻点 F 敲钟','Attack','Hold F until gold. Tap F to ring bells.'],
  ['摆荡','按住 E，变青后松手，再按跳跃','Swing','Hold E. Release on blue before jumping.'],
  ['暂停','Esc 或 P，可返回主界面或退出','Pause','Esc or P to return home or quit.']
 ]
 if(campaign)rows.splice(2,0,['瞄准',touch?'蓄力时用摇杆瞄准，松开扇刃攻击':'按住 F，WASD 八向瞄准，松开 F 攻击','Aim',touch?'Aim with the stick while charging':'Hold F, aim with WASD, release F'],['进阶',touch?'双箭头冲刺，长按羽翼滑翔':'Shift 冲刺，长按空格滑翔','Skills',touch?'Arrows to dash, hold wing to glide':'Shift to dash, hold Space to glide'])
 const list=rows.map(([a,b,c,d])=>'<span><b>'+tr(a,c)+'</b>'+tr(b,d)+'</span>').join('')
 dialog(tr('操作说明','Controls'),'<span class="keys">'+list+'</span>',[[tr('返回主界面','Main Menu'),home]],touch?tr('触屏操作','Touch'):tr('键盘操作','Keyboard'))
}
function confirmQuit(cancel){
 const msg=persistent?
  (data.active<0?tr('结束本次游戏，保留已有记录。','End this session and keep your progress.'):
   data.duel?tr('下次继续时，从本场首领战开始。','Continue from the start of this boss fight next time.'):
   data.checkpoint?tr('下次继续时，从最近点亮的金灯出发。','Continue from the last lantern next time.'):
   tr('下次继续时，从当前路段起点出发。','Continue from the start of this trail next time.')):
  tr('当前设备无法保存，退出会丢失本次进度。','Saving is unavailable. Unsaved progress will be lost.')
 dialog(tr('退出游戏？','Quit Game?'),msg,[[tr('取消','Cancel'),cancel],[tr('确认退出','Quit Game'),endSession,'exitAction']],'',cancel)
}
function endSession(){
 if(state==='stopped')return
 save()
 ui('stopped');started=false
 for(const track of tracks)track.pause()
 if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})
 if(desktop){window.chrome.webview.postMessage('quit');return}
 const android=location.href==='file:///android_asset/index.html'
 if(android){location.href='dancingstar://close';return}
 if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})
 if(preview&&level&&!level.loggedEnd)logPreview(level,'run_end',{reason:'quit'})
 game.destroy(true);level=null
 const apple=window.starNative||/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const guide=apple?tr('从屏幕底部向上轻扫即可返回主屏幕。<br>有主屏幕按钮的机型也可以按一下该按钮。','Swipe up from the bottom edge to go Home.<br>On devices with a Home button, press it once.'):tr('现在可以关闭此标签页。','You can now close this tab.')
 show('veil',true)
 $('dialog').innerHTML=filigree+'<h2>'+tr('游戏已结束','Journey Ended')+'</h2><p>'+guide+'</p><button class="primary" id="restartApp">'+tr('重新打开游戏','Reopen Game')+'</button>'
 $('restartApp').onclick=primary=()=>location.reload()
}
function pause(){
 if(state!=='play')return
 const s=level;s.physics.pause();s.tweens.pauseAll()
 const resume=()=>{ui('play');s.physics.resume();s.tweens.resumeAll();sound()}
 if(preview){
  const hint=()=>{resume();s.tip(hintFor(s));logPreview(s,'hint_requested',{id:s.roomID})}
  return dialog(tr('暂歇','Rest Awhile'),hintFor(s),[
   [tr('继续旅程','Resume'),resume],[tr('回到灯旁','Return to Lantern'),()=>{resume();s.revive(true)}],
   [tr('重看提示','Show Hint'),hint],[tr('选择关卡','Choose Trail'),()=>previewSelect(resume)],
   [tr('返回主界面','Main Menu'),toHome],[tr('退出游戏','Quit Game'),()=>confirmQuit(()=>{ui('play');pause()}),'exitAction']],profileTitle()+' · '+woodTitle(s.z),resume)
 }
 const lessons=en?(touch?['Tap twice to leap again','Double arrow to dash','Hold the wing to glide']:['Space twice to double jump','Shift to dash','Hold Space to glide']):touch?['连按羽翼二段跳','双箭头冲刺','长按羽翼滑翔']:['连按空格二段跳','Shift 冲刺','长按空格滑翔']
 dialog(tr('暂歇','Rest Awhile'),(s.trial?tr('面朝敌人，按住攻击至金色后松开。','Face the hunter. Charge until gold, then release.'):s.z?pulseKey()+tr(' 回响破障　·　风井按住跳跃',' Echo   ·   Hold jump in wells'):!data.feather?tr('单跳 · 依次落到金色路标处','Jump onto each gold ledge in order'):lessons.slice(0,s.idx+1).join(' · '))+'<br>'+tr(touch?'按住星环摆荡，松手飞出':'按住 E 摆荡，松手飞出',touch?'Hold the ring to swing. Release to fly.':'Hold E to swing. Release to fly.'),
 [[tr('继续旅程','Resume'),resume],[tr('回到灯旁','Return to Lantern'),()=>{resume();s.revive(true)}],...(s.idx===0?[[tr('重玩本段','Restart Trail'),()=>launch(0,0,true,s.trial)],[tr('林间地图','Forest Map'),()=>atlas(resume)]]:[[tr('重玩本章','Restart Chapter'),()=>launch(s.idx,0)]]),[tr('返回主界面','Main Menu'),toHome],[tr('退出游戏','Quit Game'),()=>confirmQuit(()=>{ui('play');pause()}),'exitAction']],(s.idx||s.trial? s.c.name:woodTitle(s.z))+'　 ·　 '+timeLabel(s.elapsed+(s.idx?0:data.woodTime))+tr('　 ·　 萤火 ','   ·   Fireflies  ')+total()+' / 9',resume)
}
function complete(s){
 if(campaign&&exitScene(s))return
 if(preview){s.loggedEnd=true;logPreview(s,'room_exit',{result:'clear'});logPreview(s,'run_end',{reason:'clear'});if(campaign&&s.z===guardian&&!s.stag)return launch(0,0,true,true)
 if(s.trial||!wardens[s.z])return previewEnd(s)}
 if(!s.idx&&wardens[s.z]&&!s.trial){
  data.woodTime+=s.elapsed;data.woodFalls+=s.falls
  return launch(0,0,true,true)
 }
 data.duel=false
 if(!s.idx){
  if(s.z!==guardian)return woodResult(s)
  s.elapsed+=data.woodTime;s.falls+=data.woodFalls;s.fromSave=!data.fullRun
  data.reach=guardian+1;data.zone=0
 }
 const i=s.idx,last=i===2,perfect=total()===9
 data.unlocked=Math.max(data.unlocked,i+1)
 if(!s.fromSave&&(!data.best[i]||s.elapsed<data.best[i]))data.best[i]=s.elapsed
 data.active=last?-1:i+1;data.checkpoint=0;save()
 const title=last?(perfect?tr('万萤归海','A Sea of Stars'):tr('晨光初至','First Light')):chapters[i].name+tr(' · 完',' · Complete')
 const detail=last?(perfect?tr('九盏萤火在风中相认。<br>这一夜，整片森林都亮了起来。','Nine fireflies find one another on the wind.<br>Tonight the whole forest shines.'):s.c.story+tr('<br>重游各章，集齐九枚萤火再来这里。','<br>Return to this gate with all nine fireflies.')):i?s.c.story:woods[guardian][en?6:5]
 const result=()=>dialog(title,detail,[[last?tr('返回主界面','Main Menu'):tr('前往','To ')+chapters[i+1]?.name,last?toHome:()=>launch(i+1,0)],[tr('重游本章','Play Again'),()=>launch(i,0)],...(!last?[[tr('返回主界面','Main Menu'),toHome]]:[])],
 (s.fromSave?tr('续玩 ','Resumed  '):tr('用时 ','Time  '))+timeLabel(s.elapsed)+tr('　 ·　 跌落与受伤 ','   ·   Falls  ')+s.falls+tr('　 ·　 萤火 ','   ·   Fireflies  ')+total()+' / 9',toHome)
 if(!last)return result()
 ui('ending')
 s.cam.scrollX=0
 const plane=(img,z=31)=>img.setDepth(z).setScrollFactor(0)
 const sky=plane(s.add.image(640,360,perfect?'forest':'dawn').setDisplaySize(1280,720))
 s.tweens.add({targets:sky,scaleX:sky.scaleX*1.1,scaleY:sky.scaleY*1.1,duration:6400,ease:'Sine.easeOut'})
 plane(s.add.rectangle(640,360,1280,720,0x02162d,.23))
 s.cam.fadeIn(830,255,242,209)
 const moth=plane(s.add.image(255,521,'m3').setDisplaySize(124,124),35)
 const halo=plane(glow(s,0,0,206,0xffaf3f,.62),34)
 const dest={x:perfect?871:354,y:perfect?213:292}
 const path=new Phaser.Curves.CubicBezier(new Phaser.Math.Vector2(155,584),new Phaser.Math.Vector2(520,148),new Phaser.Math.Vector2(perfect?681:820,538),new Phaser.Math.Vector2(dest.x,dest.y))
 s.tweens.addCounter({from:0,to:1,duration:4800,ease:'Sine.easeInOut',onUpdate:tw=>{
  const v=tw.getValue(),p=path.getPoint(v)
  moth.setPosition(p.x,p.y).setFlipX(!perfect&&v>.56).setScale((.48-.44*v)*(1+Math.sin(v*70)*.045))
  moth.setTexture(Math.sin(v*47)>.12?'m3':'m4')
  halo.setPosition(p.x,p.y).setDisplaySize(188-v*121,188-v*121)
 }})
 const n=perfect?155:32
 for(let j=0;j<n;j++){
  let x=rand(0,1280),target=rand(35,540),size=rand(10,42)
  const p=plane(mote(s,x,rand(650,790),size,j%4?0xffdc71:0x93ffef),33)
  s.tweens.add({targets:p,x:x+rand(-140,140),y:target,delay:rand(0,2600),duration:rand(2800,4300),ease:'Sine.easeOut'})
 }
 if(perfect)for(let j=0;j<9;j++){
  const p=plane(s.add.image(640,760,'gem').setDisplaySize(32,32),32)
  s.tweens.add({targets:p,x:dest.x+Math.cos(j*.698)*130,y:dest.y+Math.sin(j*.698)*130,delay:j*190,duration:2900,ease:'Cubic.easeOut'})
 }
 const finish=()=>{if(state==='ending')result()}
 back=primary=finish;s.time.delayedCall(5950,finish)
 s.time.delayedCall(4400,()=>{if(state==='ending')bell()})
}

// Textures and atmospheric layers shared by the title and the three maps.
function glow(s,x,y,size,tint=0xffd88a,a=.7){
 return s.add.image(x,y,'glow').setDisplaySize(size,size).setTint(tint).setAlpha(a).setBlendMode('ADD')
}
function mote(s,x,y,size,tint=0xffefaf){
 return s.add.image(x,y,'sparkle').setDisplaySize(size,size).setTint(tint).setBlendMode('ADD')
}
function fireflies(s,n){
 const a=[]
 for(let i=0;i<n;i++){
  let x=rand(0,1280),y=rand(0,720)
  let img=mote(s,x,y,rand(5,24),i%4?0xffde80:0x57ffec).setScrollFactor(0).setDepth(i%3?1:12)
  a.push({img,x,y,v:rand(.25,1.35),w:rand(6,37)})
 }
 return t=>{for(let {img,x,y,v,w} of a){
  img.setPosition((x+Math.sin(t*v+x)*w+t*v*8)%1280,y+Math.sin(t*v+y)*w)
  img.alpha=.48+.43*Math.sin(t*v*2+x)
 }}
}
function burst(s,x,y,num,col=0xffd982,speed=80){
 for(let i=0;i<num;i++){
  let p=mote(s,x,y,rand(10,32),col).setDepth(15),a=rand(0,6.28),v=rand(speed*.25,speed)
  s.tweens.add({targets:p,x:x+Math.cos(a)*v,y:y+Math.sin(a)*v-15,alpha:0,scale:0,duration:rand(270,650),ease:'Quad.easeOut',onComplete:()=>p.destroy()})
 }
}
class Title extends Phaser.Scene{
 constructor(){super('Title')}
 preload(){for(let k in art)if(!this.textures.exists(k))this.load.image(k,art[k])}
 create(){
  if(!this.textures.exists('glow')){
   for(const name of ['glow','sparkle','gem']){
    let tex=this.textures.createCanvas(name,128,128),c=tex.context
    let gr=c.createRadialGradient(64,64,0,64,64,64)
    for(let [k,a] of [[0,1],[.14,name==='glow'?.77:.95],[.35,.36],[.67,.10],[1,0]])gr.addColorStop(k,'rgba(255,255,255,'+a+')')
    c.fillStyle=gr;c.fillRect(0,0,128,128)
    if(name==='gem'){
     c.beginPath();c.moveTo(64,13);c.bezierCurveTo(57,48,14,67,64,112);c.bezierCurveTo(114,67,71,48,64,13)
     c.fillStyle='#ffbf38';c.strokeStyle='#fffaaf';c.lineWidth=4;c.shadowColor='#f80';c.shadowBlur=12;c.fill();c.stroke()
     c.fillStyle='#fffde1';c.beginPath();c.ellipse(64,71,10,19,0,0,Math.PI*2);c.fill()
    }
    tex.refresh()
   }
  }
  this.add.image(640,360,'forest').setDisplaySize(1280,720)
  this.add.image(1074,624,'p1').setDisplaySize(770,246).setDepth(2)
  glow(this,892,529,250,0xffb041,.42).setDepth(3)
  const hero=this.add.image(890,547,'m0').setDisplaySize(169,169).setFlipX(true).setDepth(4)
  this.tweens.add({targets:hero,scaleY:hero.scaleY*1.045,y:544,yoyo:true,repeat:-1,ease:'Sine.easeInOut',duration:1380})
  const star=mote(this,765,479,50).setDepth(4)
  this.tweens.add({targets:star,x:747,y:455,yoyo:true,repeat:-1,ease:'Sine.easeInOut',duration:2200})
  this.air=fireflies(this,108);level=null;home()
 }
 update(time){this.air?.(time*.001)}
}
class Trail extends Phaser.Scene{
 constructor(){super('Trail')}
 create({i,cp,z=0,trial=false}){
  level=this
  Object.assign(this,{z,trial,trialWon:false,stag:null,chimes:[],idx:i,c:preview?previewRoute(z,trial):buildRoute(z,i,trial),cp,fromSave:cp>0,elapsed:0,falls:0,objects:[],winds:[],seen:new Set(),cool:0,dying:0,leaving:0,face:1,wasGround:false,trail:0,lastCount:-1})
  const c=this.c
  this.tweens.resumeAll();this.physics.resume()
  this.bg=this.add.image(0,0,c.bg).setOrigin(0).setDisplaySize(1710,962).setScrollFactor(0)
  this.add.rectangle(640,360,1280,720,0x031932,[.24,.31,.24][i]).setScrollFactor(0)
  this.air=fireflies(this,61);this.weather=climate(this)
  // Wide overlapping canopies move at distinct depths. The collision layer stays unobstructed.
  for(let x=-260,j=0;x<c.width*1.3+490;x+=860,j++){
   const near=this.add.image(x,740+(j%3)*28,'leaves').setOrigin(0,1).setDisplaySize(1120,156)
   if(preview)near.y+=88
   near.setFlip(j%2===1,true).setScrollFactor(1.18).setDepth(13).setAlpha(.87)
   if(x<c.width*.56+1150){
    const canopy=this.add.image(x,-71-(j%3)*31,'leaves').setOrigin(0,0).setDisplaySize(1100,225)
    canopy.setFlipX(j%2===1).setScrollFactor(.53).setDepth(2).setAlpha(.92)
    canopy.setTint(c.region===0?0xf58947:c.hue)
   }
  }
  this.floors=this.physics.add.staticGroup()
  for(let l of c.ledges)this.ledge(l)
  for(let j of c.wind||[])this.wind(c.path[j])
  this.cam=this.cameras.main;this.cam.setBounds(0,0,c.width,720)
  this.cam.fadeIn(720,2,20,43)
  if(!preview&&!trial&&!cp&&!i&&[0,3,7,10].includes(z)){
   const song=[['雨眠之地','Where the Rain Sleeps'],['水的记忆','Water Remembers'],['荆棘之冠','Crown of Thorns'],['烬羽','Ashwing']][c.theme.music]
   const text=c.theme.title[en?1:0]+'    ·    ♫  '+song[en?1:0]
   const title=this.add.text(640,158,text,{font:'24px Georgia,"Microsoft YaHei"',color:'#ffe2a2',stroke:'#0c2237',strokeThickness:6}).setOrigin(.5).setScrollFactor(0).setDepth(16)
   this.tweens.add({targets:title,delay:1950,duration:950,alpha:0,y:125,onComplete:()=>title.destroy()})
  }
  this.physics.world.setBounds(0,23,c.width,1000)
  this.bodyObj=this.add.zone(100,200,34,48)
  this.physics.add.existing(this.bodyObj)
  this.b=this.bodyObj.body;this.b.setCollideWorldBounds(true);this.b.setMaxVelocity(1150,960)
  this.physics.add.collider(this.bodyObj,this.floors,undefined,(a,f)=>this.b.velocity.y>=0&&this.b.prev.y+this.b.height<=f.body.top+6)
  this.hero=this.add.image(0,0,'m0').setOrigin(.5,.835).setDepth(10)
  this.light=glow(this,0,0,128,0xffb133,.53).setDepth(8)
  this.shadow=this.add.ellipse(0,0,60,9,0x021721,.49).setDepth(7)
  makeMechanisms(this);populate(this);setupFight(this);this.firefly=null;this.finale=this.sunrise=false;if(campaign)placeFirefly(this);this.resetAtLamp()
  ui('play')
  $('clue').textContent='';show('pulse',true);$('pulse').classList.toggle('late',!!i||campaign&&campaignFlag(this));$('area').textContent=areaName(i)
  show('dash',i>0||campaign&&campaignFlag(this));this.refreshHUD();battleHUD(this)
  if(preview){
   logPreview(this,'run_start',{checkpoint:cp})
   this.tip(data.notice?tr('路线已更新，从本关起点出发','Route revised. Starting at the trailhead.'):hintFor(this))
   if(data.notice){data.notice=false;save()}
   scenery(this,0,0)
  }else this.tip(trial?tr(touch?'拖动左侧摇杆，轻按羽翼，跳上右侧擂台':'按 D 向右，空格跳上擂台。按住 F 蓄力，变金后松开',touch?'Drag the stick and tap jump to cross.':'Move right with D. Space to jump. Hold F and release at gold.'):z?woodHelp(z):cp?tr('从金灯旁醒来　 ·　 ','Back at the lantern   ·   ')+c.name:c.start,3000)
  if(cp&&i>0)this.giveHint(0)
  this.time.delayedCall(3200,()=>{if(!preview&&!trial&&this.elapsed<4800&&this.b.x<420&&state==='play')this.giveHint(0)})
  this.renderHero(0)
 }
 ledge(l){
  const {x,y,w,k,tag}=l,mid=x+w/2
  const id=l.material=this.c.plates?.includes(l.i)?5:this.c.theme.mat
  const count=preview?Math.ceil(w/475):w>800?3:1,span=w/count
  const tile=j=>this.add.image(x+span*(j+.5),y,'ledge'+id).setOrigin(.5,surfaces[id][3]).setDisplaySize(span*(count===1?1.067:1.16),clamp(span*.50,81,209)).setDepth(4)
  const land=tile(0)
  for(let j=1;j<count;j++)tile(j).setFlipX(j===1)
  if(this.idx===1)land.setTint(0xc6beff)
  if(this.idx===2)land.setTint(0xffdfb8)
  const floor=this.add.zone(mid,y+13,w,26)
  this.floors.add(floor);floor.body.checkCollision.left=floor.body.checkCollision.right=floor.body.checkCollision.down=false
  l.land=land;l.floor=floor;l.tint=[0xffffff,0xc6beff,0xffdfb8][this.idx]
  if(!tag)return
  let o={l,x:mid,y,tag}
  if(tag==='seed'){
   if(data.seeds[this.idx]&l.bit)return
   o.y=y-63
   o.img=this.add.image(mid,o.y,'gem').setDisplaySize(62,62)
   o.aura=glow(this,mid,o.y,134,0xffb118,.82).setDepth(5)
   o.ring=this.add.ellipse(mid,o.y,52,62).setStrokeStyle(1.6,0xffed91,.85).setDepth(6)
  }else if(tag==='lamp'){
   o.img=this.add.image(mid,y+3,'lamp').setOrigin(.5,1).setDisplaySize(98,128)
   o.aura=glow(this,mid,y-67,163).setDepth(6)
   o.lit=l.i<=this.cp
  }else if(tag==='end'){
   o.img=this.add.image(mid,y+5,'portal').setDisplaySize(237,229).setOrigin(.5,1)
   o.aura=glow(this,mid,y-95,270,0x4affff,.6).setDepth(6)
   this.finish=mid
  }else if(tag==='thorn'){
   o.img=this.add.image(mid,y+5,'thorns').setDisplaySize(155,65).setOrigin(.5,1)
  }else{
   o.img=this.add.image(mid,y-60,'bat').setDisplaySize(105,67)
   o.aura=glow(this,mid,y-60,102,0xff276f,.5).setDepth(5)
  }
  o.img.setDepth(6);this.objects.push(o)
 }
 wind(l){
  const left=l.x-l.gap+68,right=l.x-74
  this.winds.push({left,right,high:l.y-115})
  for(let i=0;i<24;i++){
   let x=rand(left,right),h=rand(38,175)
   const p=glow(this,x,690,90,0x54ffe5,.46).setDisplaySize(rand(9,54),h).setDepth(3)
   this.tweens.add({targets:p,y:l.y-145,alpha:0,duration:rand(1150,2000),repeat:-1,delay:rand(0,1150)})
  }
  for(let x=left+26;x<right;x+=84){
   const a=this.add.graphics().setPosition(x,513).setDepth(3)
   a.lineStyle(3,0xa5fffa,.9)
   for(let d of [0,14])a.beginPath().moveTo(-12,d).lineTo(0,d-10).lineTo(12,d).strokePath()
   this.tweens.add({targets:a,y:280,alpha:0,duration:1800,repeat:-1,delay:rand(0,600)})
  }
 }
 refreshHUD(){
  const mask=data.seeds[this.idx]
  if(this.lastCount!==mask){
   $('seeds').innerHTML=[1,2,4].map(bit=>'<svg class="'+(mask&bit?'on':'')+'"><use href="#seed"/></svg>').join('')
   this.lastCount=mask
  }
  let status=this.z?pulseKey()+tr('　·　记忆 ','   ·   Memory ')+memoryCount()+' / 3':this.idx?(this.canDash?tr('流光就绪','Dash ready'):tr('流光恢复中','Recharging')):pulseKey()+tr(' 长按蓄力 · 松开斩击',' Hold · Release to strike')
  if(preview){$('seeds').style.display='none';status=this.bird?.life&&this.bird.phase!=='sleep'||this.stag?.life?(data.muted?tr('音乐已静音','Music muted'):'♫ '+(bgm===tracks[3]?tr('烬羽','Ashwing'):tr('荆棘之冠','Crown of Thorns'))):profileTitle()}
  if(campaign&&!this.bird&&!this.stag)status=chapters[storyBook[this.c.stageID][2]].name+(campaignFlag(this)?this.canDash?tr(' · 冲刺就绪',' · Dash'):tr(' · 落地恢复',' · Land'):'')
  if($('ability').textContent!==status)$('ability').textContent=status
  $('dash').style.opacity=this.canDash?1:.4
  const p=clamp((this.b.center.x-135)/(this.finish-135)*100,0,100)+'%'
  $('route').firstElementChild.style.width=p;$('route').lastElementChild.style.left=p
 }
 tip(msg,life=3300){
  if(preview)logPreview(this,'hint_shown',{id:this.roomID,text:msg})
  $('hint').textContent=msg;$('hint').style.opacity=1;this.hintTime=life
 }
 giveHint(i){
  if(!this.idx&&!this.z&&!i&&!this.seen.has(i)){
   this.tip(tr(touch?'用摇杆和羽翼跳上金色台面，向左折返取得轻羽':'A / D 移动，空格单跳。沿金色台面向左折返取得轻羽','Follow gold ledges. Climb back left to earn a second jump.'),3900)
   this.seen.add(0);return
  }
  const h=this.c.hints.find(a=>a[0]===i)
  if(!h||this.seen.has(i))return
  this.seen.add(i);this.tip(touch&&h[2]?h[2]:h[1],4350)
 }
 resetAtLamp(){
  const p=this.c.path[this.cp],x=this.cp?p.x+p.w/2:135
  this.b.reset(x,p.y-25);this.b.setAllowGravity(true)
  this.cam.scrollX=clamp(x-415,0,this.c.width-1280)
  Object.assign(this,{coyote:.11,extra:true,canDash:true,dashing:0,cool:0,buffer:0,wasGround:false,dying:0,face:1})
  this.pulse=0;this.rest=0;resetPack(this);restoreDevices(this);resetFight(this);resetRooms(this)
  if(preview)rewindTrail(this)
  this.hero.visible=true;this.light.visible=true
 }
 revive(manual=false){
  if(this.dying||this.leaving)return
  if(preview)logPreview(this,manual?'manual_retry':'death',{hazard:this.hp?'fall':'hit',checkpoint:this.cp})
  if(!manual)this.falls++
  this.mark.clear();this.label.visible=false;this.thread.clear();this.dying=.47;this.hero.visible=false;this.shadow.visible=false;this.light.visible=false
  this.b.stop();this.b.setAllowGravity(false)
  burst(this,this.b.center.x,Math.min(678,this.b.center.y),23,manual?0xadefff:0xff919d,130)
  if(!manual){this.cam.shake(140,.004);fx(330,72,.46,.074)}
  this.cam.fadeOut(390,3,19,44)
 }
move(dt,t){
  const b=this.b,ground=b.blocked.down||b.touching.down,dir=(Number(!!held.right)-Number(!!held.left))||stickAxis
  this.ink.clear();this.thread.clear()
  this.cool-=dt;this.coyote-=dt;const lastBuffer=this.buffer;this.buffer-=dt
  if(preview&&this.attached&&held.hook&&(pressed.jump||pressed.dash))logPreview(this,'input_rejected',{action:pressed.jump?'jump':'dash',reason:'attached'})
  if(preview&&lastBuffer>0&&this.buffer<=0&&!ground&&this.coyote<=0&&(!data.feather||!this.extra||this.jumpCD>0))logPreview(this,'input_rejected',{action:'jump',reason:!data.feather?'locked':!this.extra?'spent':'cooldown'})
  if(swing(this,dt,dir)){devices(this,dt,t);this.interact(t);return}
  if(ground&&b.velocity.y>=0&&this.dashing<=0){
   this.coyote=.105;this.extra=true;this.canDash=true
   if(preview)this.jumpCD=0
   if(!this.wasGround)burst(this,b.center.x,b.bottom,6,0x98fff2,35)
  }
  this.wasGround=ground
  if(pressed.jump)this.buffer=.14
  if(dir&&this.dashing<=0)this.face=Math.sign(dir)
  if((this.idx||campaign&&campaignFlag(this))&&pressed.dash&&this.canDash&&this.cool<=0){
   this.canDash=false;this.dashing=.192;this.cool=.32;this.coyote=0
   fx(660,117,.27,.053,0,'triangle');burst(this,b.center.x,b.center.y,14,0x60faff)
  }
  this.gliding=false
  if(this.dashing>0){
   this.dashing-=dt;b.setAllowGravity(false);b.setVelocity(this.face*1060,0)
   if(this.dashing<=0){b.setAllowGravity(true);b.setVelocity(this.face*375,0)}
  }else{
   if(ground)this.fly=0
   const brake=this.slick?0:surfaces[Math.max(0,floorType(this))][2]
   const goal=dir*(this.boosted?460:365)*(campaign?chargeDrag(this):1),acc=(this.fly>0&&dir&&Math.sign(b.velocity.x)===Math.sign(dir)&&Math.abs(b.velocity.x)>365?780:dir?3100:ground?brake:2130)*dt
   b.setVelocityX(b.velocity.x+clamp(goal-b.velocity.x,-acc,acc))
   if(this.buffer>0&&(this.coyote>0||(data.feather&&this.extra&&this.jumpCD<=0))){
    let second=this.coyote<=0
    if(second){this.extra=false;this.jumpCD=1.25}
    this.buffer=0;this.coyote=0;b.setVelocityY(second?-580:-715)
    fx(second?660:355,second?1318:780,.22,.028);burst(this,b.center.x,b.bottom,second?16:8,second?0xffdb7c:0x9bffff,second?82:36)
   }
   if((this.idx===2||this.z)&&held.jump){
    let wind=this.winds.find(w=>b.center.x>w.left&&b.center.x<w.right)
    if(wind){
     wind.charge=this.elapsed-wind.last<55?wind.charge+dt:dt
     wind.last=this.elapsed
     if(wind.charge>=.28)wind.ridden=true
     const lift=clamp((wind.high-b.center.y)*4,-490,50)
     b.setVelocityY(Math.min(lift,b.velocity.y));this.extra=true;this.canDash=true;this.gliding=true
    }else if((this.idx===2||campaign&&this.c.tier===2&&campaignFlag(this))&&b.velocity.y>105){b.setVelocityY(105);this.gliding=true}
   }
   if(this.flying>0)b.setVelocityY(held.jump?-285:87)
  }
  devices(this,dt,t)
  if(b.bottom>746)this.revive()
  this.interact(t)
 }
 interact(t){
  const b=this.b,x=b.center.x,y=b.center.y
  if(this.dying||this.leaving)return
  for(let o of this.objects){
   let dx=Math.abs(x-o.x),dy=y-o.y
   if(o.gone||dx>1100)continue
   if(o.tag==='seed'){
    o.img.y=o.ring.y=o.aura.y=o.y+Math.sin(t*3+o.x)*7
    o.ring.scaleX=Math.cos(t*1.7)
    if(Math.hypot(dx,dy)<67){
     o.gone=true;o.img.destroy();o.ring.destroy();o.aura.destroy()
     data.seeds[this.idx]|=o.l.bit;save();burst(this,o.x,o.y,28,0xffdb69,115);bell()
     this.tip(tr('寻回萤火　 ·　 ','Firefly found   ·   ')+total()+' / 9',1750)
    }
   }else if(o.tag==='lamp'){
    o.aura.alpha=(o.lit?.83:.33)+Math.sin(t*3)*.11
    if(!o.lit&&dx<86&&dy>-136&&dy<9&&(!preview||onLedge(this,o.l)&&o.l.i>this.cp&&(this.z||o.l.i<7||data.feather))){
     this.cp=data.checkpoint=o.l.i;o.lit=true;if(campaign)markLantern(this);save();bell()
     burst(this,o.x,o.y-69,23);this.tip(persistent?tr('金灯已点亮　 ·　 进度已保存','Lantern lit   ·   Progress saved'):tr('金灯已点亮　 ·　 本次旅程有效','Lantern lit   ·   This session only'),1950)
    }
   }else if(o.tag==='end'){
    o.aura.alpha=.43+Math.sin(t*2)*.21
    if(!this.bird?.life&&!this.stag?.life&&dx<64&&dy>-187&&dy<4){
     this.leaving=1.06;this.physics.pause();bell()
     burst(this,x,y,50,0xb8ffed,205)
     this.tweens.add({targets:this.hero,y:o.y-103,alpha:0,scale:0,duration:810})
     this.cam.flash(670,162,250,236)
    }
   }else if(o.tag==='thorn'){
    if(dx<73&&dy>-58&&dy<6){hurt(this);break}
   }else{
    const danger=hunt(this,o,t)
    if(Math.hypot(x-o.img.x,y-o.img.y)<46){
     if(this.dashing>0||(b.velocity.y>60&&y<o.img.y-12)){
      burst(this,o.img.x,o.img.y,18,0xff92f0,102);fx(500,145,.26)
      drop(this,o.img.x,o.img.y);o.img.destroy();o.aura.destroy();o.gone=true
      if(this.dashing<=0)b.setVelocityY(-580)
      this.canDash=true;this.cool=0;this.extra=true
     }else if(danger){hurt(this);break}
    }
   }
  }
  for(const [i] of this.c.hints){
   let l=this.c.path[i]
   if((i!==0||x>263)&&x>=l.x-40&&x<l.x+l.w)this.giveHint(i)
  }
 }
 renderHero(t){
  let b=this.b,x=b.center.x,y=b.bottom,air=!b.blocked.down&&!b.touching.down,run=Math.abs(b.velocity.x)>26
  let idx=this.attached?3:this.dashing>0?5:air?this.gliding||b.velocity.y>0?4:3:run?1+Math.floor(t*12)%2:0
  const size=[90,94,94,89,98,104][idx]
  let bob=!air&&run?Math.sin(t*38)*2:0
  this.hero.setTexture('m'+idx).setDisplaySize(size,size+(idx===0?Math.sin(t*3)*3:0)).setFlipX(this.face<0)
   .setPosition(x-this.face*(idx?12:5),y+bob+(idx===4?-1:idx===3?-6:0))
  if(this.casting){
   const u=Math.min(1,this.charge/.32)
   this.hero.setAngle(-this.face*12*u+(campaign?Math.sin(this.aim)*this.face*27:0)).setDisplaySize(size+6*u,size-12*u)
   this.light.setTint(u<1?0x7cfbff:0xffc55e).setAlpha(.54).setDisplaySize(155+30*Math.sin(23*t),160)
  }else{
   this.hero.setAngle(0)
   this.light.setTint(0xffb133).setAlpha(.53).setDisplaySize(128,128)
  }
  this.light.setPosition(x,y-30)
  this.shadow.setPosition(x,y+1).setVisible(!air)
  if(this.trail<t&&(run||air)){
   this.trail=t+(this.dashing>0?.012:.055)
   if(this.dashing>0){
    const ghost=this.add.image(this.hero.x,y,'m5').setOrigin(.5,.835).setDisplaySize(104,104).setDepth(8).setTint(0x81fffc).setFlipX(this.face<0).setAlpha(.44).setBlendMode('ADD')
    this.tweens.add({targets:ghost,alpha:0,duration:230,onComplete:()=>ghost.destroy()})
   }
   const p=mote(this,x-this.face*25,y-22+rand(-9,9),this.dashing>0?55:rand(10,23),this.dashing>0?0x67fffe:0xffbf59).setDepth(9)
   this.tweens.add({targets:p,x:p.x-this.face*rand(15,46),y:p.y+rand(-20,20),alpha:0,scale:0,duration:390,onComplete:()=>p.destroy()})
  }
 }
 update(now,delta){
  if(state!=='play')return
  const dt=Math.min(delta,40)*.001,t=(this.elapsed+=dt*1000)*.001
  this.air(t);this.weather(t)
  if(this.leaving){if((this.leaving-=dt)<=0)complete(this);return}
  if(this.dying){
   if((this.dying-=dt)<=0){this.resetAtLamp();if(preview)logPreview(this,'respawn_ready',{checkpoint:this.cp});this.cam.fadeIn(350,3,19,44)}
   else return
  }
  if(preview)for(const label of this.walls.values())label.visible=false
  combat(this,t,dt)
  if(this.z&&!this.trial&&!this.dying)echoes(this,t,dt)
  if(!this.dying)creatures(this,t,dt)
  if(!this.dying)this.move(dt,t);pressed={}
  if(!this.dying&&!this.leaving)this.renderHero(t)
  if(preview)scenery(this,dt,t)
  else{
  const target=clamp(this.b.center.x-495,0,this.c.width-1280)
  this.cam.scrollX+=(target-this.cam.scrollX)*(1-Math.exp(-7.9*dt))
  this.bg.setPosition(-this.cam.scrollX/(this.c.width-1280)*430,-117+Math.sin(t*.19)*7)
  }
  if((this.hintTime-=delta)<0)$('hint').style.opacity=0
  this.refreshHUD();battleHUD(this)
 }
}
game=new Phaser.Game({type:Phaser.AUTO,parent:'world',width:1280,height:720,backgroundColor:'#06192a',
 banner:false,audio:{noAudio:true},render:{antialias:true,powerPreference:'high-performance'},
 physics:{default:'arcade',arcade:{gravity:{x:0,y:1770},fps:60,fixedStep:true}},scene:[Title,Trail]})
