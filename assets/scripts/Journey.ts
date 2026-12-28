// Homeward simulation. Only the presentation adapter imports cc.
// Positions use campaign pixels. Input, timers and combat advance at 60 Hz.
import { Motion } from './Motion'
import { Stage } from './Stage'

export function createJourney(host, story) {
const campaign=true,preview=true,profile:string='campaign'
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),rand=(a,b)=>a+(b-a)*Math.random()
const count=n=>(n&1)+((n>>1)&1)+((n>>2)&1)
const data:any={zone:0,memories:0,active:-1,checkpoint:0,seeds:[0,0,0],muted:false,volume:.8,reduced:false,quality:2,shake:true}
let persistent=true
const saveKey='dancingstar-native-v3'
for(const key of [saveKey,saveKey+'-backup','lumentide-campaign-v2']){
 try{
  const raw=host.read(key)
  if(!raw)continue
  const snapshot=JSON.parse(raw)
  if(!snapshot||typeof snapshot!=='object'||Array.isArray(snapshot)||!Array.isArray(snapshot.cleared))continue
  Object.assign(data,snapshot)
  if(!Number.isFinite(data.volume))data.volume=.8
  data.volume=clamp(data.volume,0,1)
  if(![0,1,2].includes(data.quality))data.quality=2
  break
 }catch{persistent=false}
}
function save(){
 try{host.write(saveKey,JSON.stringify(data));persistent=true}catch{persistent=false}
}
let en=data.language==='en',touch=host.touch
const tr=(zh,english)=>en?english:zh
let state='home', level=null, menu=null,held:Record<string,boolean>={},pressed:Record<string,boolean>={},stickAxis=0,stickY=0
let track=0
function tune(i){track=i}
function fx(f,end,len=.18,vol=.047,delay=0,type='sine'){host.fx?.(f,end,len,vol,delay,type)}
function bell(){fx(880,882,1,.055);fx(1320,1318,1.2,.035,.09);fx(1760,1764,1.25,.026,.2)}
function profileTitle(){return tr('星归','Homeward')}
const hud={}
const field=k=>hud[k]??={textContent:'',hidden:false}
const show=(k,v)=>field(k).hidden=!v
const logPreview=(..._ignored:unknown[])=>{}
function clearKeys(){stickAxis=stickY=0;held={};pressed={};if(level)level.casting=false}
function ui(next){state=next;menu=null;clearKeys()}
function dialog(title,body,buttons,sub='',cancel){
 ui('modal')
 menu={title,body,buttons,sub,cancel:cancel||buttons[buttons.length-1][1]}
}
function toHome(){ui('home');level=null;tune(0)}
function launch(i,cp,keepZone,practice=false){
 const z=data.zone,trial=!!(practice&&wardens[z])
 data.duel=trial||!!(practice&&z===guardian)
 if(data.duel)data.lantern=null
 data.active=0;data.checkpoint=cp;save()
 tune(z===guardian&&data.duel?2:storyBook[data.stage][1]%2)
 const scene=new Trail()
 scene.create({i:0,cp:trial?0:cp,z,trial})
}
function resume(){ui('play')}
function pause(){
 if(state!=='play')return
 const s=level
 dialog(tr('暂歇','Paused'),hintFor(s),[
 [tr('继续旅程','Resume'),resume],
 [tr('回到灯旁','Return to Lantern'),()=>{resume();s.revive(true)}],
 [tr('重看提示','Show Hint'),()=>{resume();s.tip(hintFor(s))}],
 [tr('战役地图','Campaign'),()=>campaignMap(resume)],
 [tr('设置','Options'),()=>options(()=>{resume();pause()})],
 [tr('返回主界面','Main Menu'),toHome]],stageTitle(s.c.stageID),resume)
}
function options(cancel){
 const toggle=(k)=>()=>{data[k]=!data[k];save();options(cancel)}
 const flag=k=>data[k]?tr('开','On'):tr('关','Off')
 dialog(tr('设置','Options'),'',[
 [tr('音量','Volume')+'   '+Math.round(data.volume*100)+'%',()=>{data.volume=(Math.round(data.volume*10)+2)%12/10;if(data.volume>1)data.volume=0;data.muted=false;save();options(cancel)}],
 [tr('静音','Mute')+'   '+flag('muted'),toggle('muted')],
 [tr('震屏','Shake')+'   '+flag('shake'),toggle('shake')],
 [tr('减少动态效果','Reduced motion')+'   '+flag('reduced'),toggle('reduced')],
 [tr('粒子密度','Particles')+'   '+[tr('低','Low'),tr('中','Mid'),tr('高','High')][data.quality],()=>{data.quality=(data.quality+1)%3;save();options(cancel)}],
 [tr('返回','Back'),cancel]],profileTitle(),cancel)
}
function campaignMap(cancel){
 dialog(tr('战役地图','Campaign'),'',[[tr('返回','Back'),cancel],[tr('守卫图鉴','Guardians'),()=>folio(0,()=>campaignMap(cancel))],[tr('来路','Journal'),()=>storyLog(()=>campaignMap(cancel))]],bookTitle(),cancel)
 menu.cards=[0,1,2].flatMap(i=>[...mainKeys.slice(4*i,4*i+4),'M'+(i+1)].map(id=>({id,title:stageTitle(id),done:data.cleared.includes(id),lit:data.fireflies.includes(id),current:id===data.stage,action:available(id)?()=>enterStory(id):null})))
}
function complete(s){
 if(exitScene(s))return
 if(s.z===guardian&&!s.stag||wardens[s.z]&&!s.trial)return launch(0,0,true,true)
 campaignEnd(s)
}

// Preview stages have explicit source IDs. Each row is x, collision width, top, function, timing.
const previewStages:any={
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
  c={path,ledges:[...path,...safety],width:path.slice(-1)[0].x+path.slice(-1)[0].w}
 }
 c.stageID=campaign?id:arena||moon?arenaIDs[z]:plan.id
 c.plan=arena||moon?{}:plan
 c.moon=moon
 if(campaign){c.tier=storyBook[id][2];c.wind=c.plan.wind||[]}
 c.theme={...theme,music:region%2}
 return Object.assign(c,{region,hue:0xffffff,bg:['bg_autumn_panorama','bg_rain_panorama','bg_frost_panorama','bg_moon_panorama'][region],rooms:[],orbs:[],choirs:[],hints:[],name:woodTitle(z)})
}
// Campaign IDs, stage sources, biome, movement tier and named lanterns are explicit.
// Geometry uses the same coordinates as the original one-way collision layer.
const storyBook={
 'C1-01':[0,0,0,['hollow','canopy']],
 'C1-02':[1,0,0,['beach','bells']],
 'C1-03':[2,0,0,['bough','nest','roost']],
 'C1-04':[3,1,0,['pier','falls','watch']],
 'C2-01':[4,1,1,['dock','ferry']],
 'C2-02':[6,1,1,['well','courtyard','tide']],
 'C2-03':[7,2,1,['inlet','mirror']],
 'C2-04':[9,2,1,['roots','veil','web']],
 'C3-01':[8,3,2,['wind','sun','summit']],
 'C3-02':[11,3,2,['stair','tower','roof']],
 'C3-03':[12,3,2,['altar','trial','guards','rings','eclipse']],
 'C3-04':[13,3,2,['moon']],
 M1:[14,0,0,['cradle']],M2:[15,1,1,['letter']],M3:[16,3,2,['river']]
}
const campaignKeys=Object.keys(storyBook),mainKeys=campaignKeys.slice(0,12)
const sidePaths={M1:['C1-03','C1-04',1],M2:['C2-02','C2-03',2],M3:['C3-02','C3-03',4]}
const idFor=z=>campaignKeys.find(id=>storyBook[id][0]===z)
const storyLayouts={
 4:{rooms:[0,1570,2630,4200],steps:[
  [0,870,427],[1050,460,413],[1620,536,452,'lamp'],
  [2656,499,449],[3290,221,349,'flip',1.55],[3650,276,222],
  [4046,490,372,'lamp'],[5036,212,347,'break',1.85],[5360,530,470,'end']
 ],safety:[[682,700,563],[3180,350,555],[3660,316,501]],enemies:[[3,0,1.04]],
 cues:[[80,'在平地试一次冲刺','Try a dash on the pier.'],[1590,'跑到边缘，二段跳后冲刺过河','Double jump at the edge, then dash across.'],[3980,'先起跳，冲到断木上再向右跳','Dash to the cracked beam and leap off.']]},
 6:{turn:[1700,2350,2010],rooms:[0,1490,2860,4190],steps:[
  [0,630,524],[1165,389,338],[1670,350,442,'lamp'],
  [2140,223,336],[1840,160,227],[2160,286,157],
  [2590,196,326,'flip',1.55],[2900,508,481,'lamp'],
  [3958,373,304],[4440,520,420,'lamp'],[5090,442,482,'end']
 ],wind:[1,8],enemies:[[8,1,1.09]],cues:[[0,'跳进蓝色气流，按住跳跃升高','Jump into the current and hold jump to rise.'],[1650,'沿右侧上升，再折回左上方','Climb right and turn back to the left.'],[2830,'再借一次风，留意高处的伏击','Ride the second current. Watch the far ledge.'],[4400,'跨过浪头，再靠近铠王反击','Leap the wave and close in to strike.']]},
 7:{...previewStages[7],rooms:[0,1220,2360,4380],
  steps:[[0,880,470],[995,424,470],...previewStages[7].steps.slice(1).map(([x,...rest])=>[x+924,...rest])],
  safety:[[4480,660,536],[1420,733,565]],lights:[[5,3,0]],
  cues:[[0,'先试着松开方向，冰面需要提前刹车','Release movement early. Ice carries you forward.'],[930,'光带耗尽，冰面就会消隐','Cross before the ice fades.'],[2310,'三连摆 · 每环变青后松开再抓','Three rings. Release on blue, then grab again.']]},
 9:{rooms:[0,1400,2850,4270],steps:[
  [0,1110,486,'snow'],[1240,410,416,'lamp'],
  [1790,836,463,'hail'],[2750,236,362,'break',1.66],[3100,422,455,'lamp'],
  [3660,714,435,'hail'],[4510,239,339,'flip',1.37],[4860,485,424,'lamp'],[5460,455,490,'end']
 ],enemies:[[5,0,1.13]],cues:[[0,'练习 · 冰晶锁定后离开红色区域','Practice. Leave the marked lane before ice falls.'],[1210,'引开落冰，给下一跳留出跑道','Bait the ice away from your takeoff.'],[3060,'引开甲虫与冰柱，翻板上不要停','Lure the beetle and the ice aside. Keep moving.'],[4810,'织母标记脚下时，先换位再反击','Move out of the marked lane before striking.']]},
 8:{rooms:[0,1660,2880,4210],steps:[
  [0,642,321],[1380,452,507,'lamp'],[1940,295,508],
  [2770,485,302,'lamp'],[4095,423,493,'lamp'],[4660,198,372,'flip',1.52],
  [4970,173,257,'break',1.52],[5300,471,409,'end']
 ],safety:[[528,766,543],[3810,314,581]],wind:[3],cues:[[0,'起跳后一直按住跳跃，展开翅翼滑翔','Keep holding jump after takeoff to glide.'],[1380,'跃入风井，不松开翅翼','Hold jump through the updraft.'],[2720,'飞越日栈 · 快到对岸再收翼','Glide across the long span. Fold near the far shore.']]},
 11:{turn:[1500,2190,1800],rooms:[0,1750,3050,4370],steps:[
  [0,490,523],[1025,296,348],[1430,376,467,'lamp'],
  [1940,210,350,'flip',1.81],[1650,164,240],[1940,251,152],
  [2310,247,276,'break',1.5],[2710,439,430,'lamp'],
  [3700,300,262],[4140,385,355,'lamp'],[5090,356,450],[5570,434,381,'end']
 ],wind:[1,8],anchors:[[9,241,132,true]],enemies:[[6,1,.85]],cues:[[0,'沿塔内的风井向上','Ride the current up the spire.'],[1410,'踏上翻板，折向左上方的枝头','Use the hinge to spring back to the left.'],[2690,'借第二口井直达塔顶','Rise through the upper shaft.'],[4110,'从塔顶牵丝荡向河岸','Swing from the roof to the riverbank.']]},
 12:{rooms:[0,1190,2760,4300],steps:[
  [0,367,492,'lamp'],[367,795,492,'lesson'],[1162,408,492,'lamp'],[1570,940,492,'parry'],
  ...previewStages[12].steps.map(([x,...rest])=>[x+2510,...rest])],
  safety:[[5389,520,527]],lights:[[5,0,2],[7,2,0,true]],
  cues:[[0,'练习 · 金球靠近时轻点回响，两次即可','Practice. Tap Echo as the gold orb approaches, twice.'],[1160,'跃过红刺，弹回两道金光','Leap over red spikes. Return two golden orbs.'],[2520,'点灯击退两波守卫，唤出双环','Light the lamp. Defeat both guards to summon the rings.']]},
 13:{rooms:[0,1150],steps:[[0,631,448],[741,311,358],[1160,504,476,'lamp'],[1780,452,478,'end']],
  cues:[[0,'月桥尽头，守月者还在等你','The Keeper waits at the far end of the moon bridge.'],[1110,'金光归还月亮，红刺从上方跃过','Return gold to the moon and jump over red.']]},
 14:{turn:[690,1310,960],rooms:[0,1090,1930],steps:[[0,544,502],[660,235,399],[1000,295,295],[732,154,184],[1050,320,123],[1520,368,289,'lamp'],[2000,205,390,'flip',2.1],[2380,523,478,'end']],
  safety:[[555,713,553]],cues:[[0,'听见摇篮了吗？沿树冠向左回望','Listen for the cradle. Turn left in the canopy.']]},
 15:{rooms:[0,1510,2420],steps:[[0,540,222],[643,172,319,'break',2.2],[970,307,420],[1400,513,526,'lamp'],[2448,330,315],[2570,177,174],[2880,455,276,'end']],
  wind:[4],cues:[[0,'沉到井底，再循回信的风上岸','Descend to the letter, then ride the rising current.']]},
 16:{rooms:[0,1430,2430],steps:[[0,521,297],[1390,457,486,'lamp'],[1940,413,355,'beacon'],[2918,302,450],[3350,510,383,'end']],
  lights:[[2,1,0]],cues:[[0,'让暗河托住翅翼，点亮告别的灯','Glide down the river and light the last lamp.']]}
}
function campaignPlan(z){return storyLayouts[z]||previewStages[z]}
function campaignFlag(s){return !!s.c.tier&&!s.trial&&!s.stag}
function stageTitle(id){
 const z=storyBook[id][0]
 return (sidePaths[id]?'✦ ':id.slice(1)+'  ')+woodTitle(z)
}
function campaignRestore(){
 const d=data
 d.cleared=campaignKeys.filter(id=>d.cleared?.includes?.(id))
 d.memories=Object.keys(sidePaths).reduce((v,id)=>v|(d.cleared.includes(id)?sidePaths[id][2]:0),0)
 if(!campaignKeys.includes(d.stage)||!available(d.stage)){d.stage='C1-01';d.active=-1;d.duel=false;d.lantern=null}
 const [z,,,lights]=storyBook[d.stage]
 restoreTale()
 d.zone=z;d.duel=!!(d.duel&&(wardens[z]||z===guardian))
 const idx=lights.indexOf(d.lantern)
 const candles=campaignPlan(z).steps.flatMap((row,i)=>row[3]==='lamp'?[i]:[])
 d.checkpoint=d.duel?0:candles[idx]||0
 d.feather=!!d.feather||d.stage!=='C1-01'
 d.revision=revision
}
function available(id){
 const before=sidePaths[id]?.[0]||mainKeys[mainKeys.indexOf(id)-1]
 return id==='C1-01'||!!before&&data.cleared.includes(before)
}
function enterStory(id,cp=0,duel=false){
 if(!available(id))return
 data.stage=id;data.zone=storyBook[id][0]
 if(!cp)data.lantern=null
 launch(0,cp,true,duel)
}
function markLantern(s){
 const names=storyBook[s.c.stageID][3]
 data.lantern=names[s.c.path.filter(l=>l.tag==='lamp').findIndex(l=>l.i===s.cp)]
}
function bookTitle(){
 const n=mainKeys.filter(id=>data.cleared.includes(id)).length
 return tr('萤火 ','Fireflies ')+data.fireflies.length+' / 9  ·  '+tr('主线 ','Trails ')+n+' / 12   ·   '+tr('记忆 ','Memories ')+memoryCount()+' / 3'
}
function campaignEnd(s){
 const id=s.c.stageID,d=data
 if(!d.cleared.includes(id))d.cleared.push(id)
 if(sidePaths[id])d.memories|=sidePaths[id][2]
 const side=Object.keys(sidePaths).find(m=>sidePaths[m][0]===id)
 const next=sidePaths[id]?.[1]||mainKeys[mainKeys.indexOf(id)+1]
 d.active=next?0:-1;d.stage=next||'C1-01';d.zone=storyBook[d.stage][0];d.lantern=null;d.duel=false;d.checkpoint=0
 d.facts=[...new Set([...d.facts,...(stageNotes[id].reveals_on_clear||[])])]
 if(!next){d.finished=true;d.lastEnding=endingId();if(!d.endings.includes(d.lastEnding))d.endings.push(d.lastEnding)}
 save();tune(0)
 const map=()=>campaignMap(toHome)
 const chapterEnd=id==='C1-04'||id==='C2-04'
 const desc=next?copyOf(stageNotes[id].clear_copy)+(chapterEnd?'<br>'+copyOf('CHAPTER.'+id.slice(0,2)+'.CLEAR'):''):copyOf(d.lastEnding+'.BODY')+'<br>'+copyOf(d.lastEnding+'.CODA')
 dialog(next?stageTitle(id):copyOf(d.lastEnding+'.TITLE'),desc,[
  ...(next?[[tr(chapterEnd?'进入下一章　':'前往　',chapterEnd?'Next chapter · ':'To ')+stageTitle(next),()=>enterStory(next)]]:[]),
  ...(side?[[tr('探寻　','Seek ')+stageTitle(side),()=>enterStory(side)]]:[]),
  [tr('战役地图','Campaign'),map],[tr('返回主界面','Main Menu'),toHome]],bookTitle(),toHome)
}

function campaignHints(s){
 if(s.trial||s.stag)return
 const x=s.b.center.x
 const cue=s.c.plan.cues?.filter(a=>x>=a[0]).slice(-1)[0]
 if(!cue||s.lastCue===cue)return
 s.lastCue=cue
 s.tip(cue[en?2:1]+(s.z===4?touch?tr(' · 双箭头',' · Arrows'):' · Shift':''),3600)
}
function campaignEnemies(s){
 if(s.trial||s.stag)return
 for(const [i,kind,speed] of s.c.plan.enemies||[]){
  const l=s.c.path[i],x=l.x+l.w*.63,y=l.y-[24,121,44][kind]
  s.pack.push({i,l,kind,x,y,px:x,py:y,speed,seed:i*3,reach:[300,400,460][kind],
   aura:glow(s,x,y,127,[0xff9c5b,0xb482ff,0xff527b][kind],.48).setDepth(6)})
 }
}
function rewindCampaign(s){
 s.lastCue=null
 s.rituals=s.c.path.filter(l=>['lesson','parry','snow','hail'].includes(l.kind)).map(l=>({
  l,done:l.i<s.cp,clock:0,score:0,round:0,bolt:null
 }))
}
function trainingField(s){
 const x=s.b.center.x
 return s.rituals?.find(r=>!r.done&&['lesson','parry'].includes(r.l.kind)&&x>=r.l.x-55&&x<r.l.x+r.l.w+20)
}
function campaignDevices(s,dt,t){
 followFirefly(s,t);endingLights(s)
 campaignHints(s)
 const b=s.b,x=b.center.x,g=s.ink
 for(const r of s.rituals){
  const {l}=r,edge=l.x+l.w-28
  if(r.done||x<l.x-900||x>edge+300)continue
  if(l.kind==='snow'||l.kind==='hail'){
   if(!r.clock&&x>=l.x&&x<edge){r.mark=clamp(x,l.x+32,edge-29);r.clock=1.88}
   if(r.clock<=0)continue
   const n=1.88-r.clock,y=66+clamp((n-.84)/.37,0,1)*(l.y+30),u=r.mark
   r.clock=Math.max(0,r.clock-dt)
   if(n>1.26)continue
   g.fillStyle(0xff604d,.18).fillRect(u-41,58,82,l.y-58)
   g.lineStyle(3,0xff8563,.98).lineBetween(u-41,l.y-4,u+41,l.y-4)
   g.fillStyle(0x82d5ff,1).fillTriangle(u-31,y-86,u+31,y-86,u,y)
   g.fillStyle(0xecffff,1).fillTriangle(u-21,y-86,u+4,y-86,u,y)
   if(Math.abs(x-u)<42&&b.center.y<y+21&&b.center.y>y-108&&l.kind==='hail')hurt(s,18)
   continue
  }
  const practice=l.kind==='lesson'
  sealArt(s,edge,(practice?tr('练习','Practice'):tr('弹反','Parry'))+'  '+r.score+' / 2')
  if(x>edge-18&&x<edge+110){
   const vy=b.velocity.y;b.reset(edge-19,b.center.y);b.setVelocity(0,vy);s.dashing=0;b.setAllowGravity(true)
  }
  if(x<l.x-55)continue
  if(!r.bolt&&(r.clock-=dt)<=0){
   const gold=practice||r.round%2===1
   r.bolt={x:edge-30,y:l.y-(gold?45:20),gold,back:false};r.round++
  }
  const p=r.bolt
  if(!p)continue
  p.x+=(p.back?720:practice?-270:-350)*dt
  if(p.gold){
   g.fillStyle(0xffbc4b,1).fillCircle(p.x,p.y,18).fillStyle(0xfffbd8).fillCircle(p.x,p.y,10)
   g.lineStyle(2,0xffedab).strokeCircle(p.x,p.y,27)
  }else for(const dx of [-19,0,19])g.fillStyle(0xff556a).fillTriangle(p.x+dx-12,p.y+10,p.x+dx+12,p.y+10,p.x+dx,p.y-33)
  const d=Math.hypot(x-p.x,b.center.y-p.y)
  if(p.gold&&!p.back&&d<199&&s.parry>0){p.back=true;s.parry=0;burst(s,p.x,p.y,14,0xffeba1);bell()}
  if(p.back&&p.x>=edge){
   r.score++;r.bolt=null;r.clock=.74
   if(r.score===2){r.done=true;burst(s,edge,l.y-78,25,0xffd762);s.tip(tr('月印已解','Moon seal lifted'))}
  }else if(!p.back&&(d<38||p.x<l.x-88)){
   if(d<38&&!practice)hurt(s,16)
   r.bolt=null;r.clock=.7
   if(practice)s.tip(tr('金球靠近身体时轻点 ','Tap when gold draws near · ')+pulseKey())
  }
 }
 if(s.stag&&!s.stag.life&&!s.sunrise){
  s.sunrise=true
  const dawn=s.add.image(640,360,'dawn').setDisplaySize(1280,720).setScrollFactor(0).setDepth(.5).setAlpha(0)
  s.tweens.add({targets:dawn,alpha:1,duration:1500})
 }
}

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
  if(tier&&low&&a.clock<4.2)field('clue').textContent=tr('跃过火羽 · 落地反击','Leap the embers · Strike on landing')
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
  field('clue').textContent=[tr('举钳 · 跃过浪头','Claw raised · Jump'),tr('回潮 · 留意身后','Undertow · Watch behind'),tr('喷泉锁定 · 先横移','Geyser · Sidestep')][tier]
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
  field('clue').textContent=[tr('引开冰柱','Bait the ice'),tr('双落冰 · 看清退路','Twin ice · Leave a way out'),tr('落冰接冰梭 · 起跳','Ice sweep · Jump')][tier]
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

// Narrative adapter for the full campaign only. Safe transitions never run the physics loop.
const fireflySites={
 'C1-01':[6,91],'C1-02':[6,62],'C1-03':[8,80],
 'C2-01':[5,78],'C2-02':[5,64],'C2-03':[2,82],
 'C3-01':[6,75],'C3-02':[5,67],'C3-03':[9,71]
}
const stageNotes=Object.fromEntries([...story.stages,...story.memories].map(row=>[row.id,row]))
const copyTable=Object.fromEntries(story.strings.map(({id,text})=>[id,text]))
const copyOf=id=>copyTable[id][en?'en':'zh-CN']
const endingId=()=>data.fireflies.length===9?'END.SEA':'END.FIRST'
function restoreTale(){
 data.fireflies=Object.keys(fireflySites).filter(id=>data.fireflies?.includes(id))
 data.scenes=story.scenes.filter(c=>data.scenes?.includes(story.revision+'/'+c.id)).map(c=>story.revision+'/'+c.id)
 data.facts=[...new Set(data.cleared.flatMap(id=>stageNotes[id].reveals_on_clear||[]))]
 data.endings=story.endings.filter(e=>data.endings?.includes(e.id)).map(e=>e.id)
}
function placeFirefly(s){
 const id=s.c.stageID,site=fireflySites[id]
 if(!site||data.fireflies.includes(id)||s.trial)return
 const l=s.c.path[site[0]]
 const x=l.x+l.w/2,y=l.y-site[1]
 s.firefly={id,x,y,sprite:s.add.image(x,y,'gem').setDisplaySize(37,48).setDepth(7),
  halo:glow(s,x,y,130,0xffd05d,.93).setDepth(6)}
}
function followFirefly(s,t){
 const q=s.firefly
 if(!q)return
 const h=q.y+5*Math.sin(t*3)
 q.sprite.y=q.halo.y=h
 for(let j=0;j<4;j++){
  const a=t*2+j*Math.PI/2
  s.ink.fillStyle(0xffed91,.92).fillCircle(q.x+26*Math.cos(a),h+18*Math.sin(a),2.8)
 }
 if(Math.hypot(q.x-s.b.center.x,h-s.b.center.y)<56){
  data.fireflies.push(q.id);save();bell();burst(s,q.x,h,23,0xffde65)
  s.tip(tr('萤火归来　','Light found   ')+data.fireflies.length+' / 9')
  q.sprite.destroy();q.halo.destroy();s.firefly=null
 }
}
function readScene(c,done,n=0){
 const speakers={narrator:['刻文','Inscription'],moth:['灯蛾旅人','The Moth'],traveler_memory:['持灯旅人','Lantern Bearer'],
  ashwing:['烬羽巡猎者','Ashwing'],tidebreaker:['潮汐铠王','Tidebreaker'],frostweaver:['镜霜织母','Frostweaver'],moonkeeper:['守月之鹿','Moon Keeper']}
 const l=c.lines[n],author=speakers[l.speaker][en?1:0]
 const end=n+1===c.lines.length
 dialog(author,'<span class="tale">'+copyOf(l.copy_id)+'</span>',[
  [end?tr('继续','Continue'):tr('下一句','Next'),end?done:()=>readScene(c,done,n+1)],
  [tr('跳过','Skip'),done]],(l.time_layer==='past'?tr('旧时回声 · ','Faint Echo · '):'')+stageTitle(c.stage_id)+'   '+(n+1)+' / '+c.lines.length,done)
}
function exitScene(s){
 const id=s.c.stageID,c=story.scenes.find(item=>item.stage_id===id)
 if(!c||s.z===guardian&&!s.stag||[6,9].includes(s.z)&&!s.trial||s.z===2&&s.trial)return false
 const key=story.revision+'/'+c.id
 if(data.scenes.includes(key)||!c.requires_facts.every(f=>data.facts.includes(f)))return false
 const done=()=>{
  data.scenes.push(key)
  data.facts=[...new Set([...data.facts,...c.reveals_facts])]
  save();complete(s)
 }
 readScene(c,done)
 return true
}
function storyLog(cancel,n=0){
 const items=campaignKeys.filter(id=>data.cleared.includes(id))
 if(!items.length)return dialog(tr('来路','Remembrance'),story.opening.map(copyOf).join('<br>'),[[tr('返回','Return'),cancel]],profileTitle(),cancel)
 const id=items[n],q=stageNotes[id],c=story.scenes.find(item=>item.stage_id===id&&data.scenes.includes(story.revision+'/'+item.id))
 const turn=delta=>storyLog(cancel,(n+delta+items.length)%items.length)
 dialog(stageTitle(id),'<span class="journal">'+[q.enter_copy,q.inspect_copy||q.body_copy,q.clear_copy].map(copyOf).join('<br>')+'</span>',[
  [tr('下一页','Next'),()=>turn(1)],[tr('上一页','Previous'),()=>turn(-1)],
  ...(c?[[tr('回看对话','Replay'),()=>readScene(c,()=>turn(0))]]:[]),[tr('返回','Back'),cancel]],(n+1)+' / '+items.length,cancel)
}
function endingLights(s){
 if(s.finale||!s.sunrise||endingId()!=='END.SEA')return
 s.finale=true
 for(let j=0;j<9;j++){
  const x=240+110*j,y=355+72*Math.sin(j*.95)
  const p=glow(s,x,545,118,0xffed79,.85).setDepth(6)
  s.tweens.add({targets:p,y,duration:970,delay:j*85,ease:'Sine.easeOut',onComplete:()=>burst(s,x,y,9,0xffeca1)})
 }
}

// [gap, width, surface Y, art, event]. Branches use absolute offsets from a ledge.
const chapters:any[]=[
{name:"月照林",bg:"forest",start:"寻回散落的萤火，穿过林尽头的月门",
story:"第一盏灯亮了。水底传来一声久违的回响。",
steps:[
[0,505,530,0],[123,255,458,1],[143,240,390,0,'seed'],[175,390,509,0,'thorn'],[134,225,430,1],[172,325,355,2,'lamp'],
[565,285,450,1],[175,275,525,0],[179,210,420,1],[183,335,358,0,'bat'],[200,365,468,2,'lamp'],
[242,280,350,1],[206,435,502,0,'thorn'],[206,205,410,2,'seed'],[182,190,340,1],[236,460,463,2,'end']],
branches:[[7,15,271,198,'seed'],[6,-110,235,158]],
hints:[[0,"A / D  移动　　空格  跳跃　　再按一次  二段跳","左侧移动　　右侧羽翼跳跃，连按两次二段跳"],
[2,"金色萤火藏在树梢，收集它们可解锁另一种结局","收集金色萤火，解锁另一种结局"],
[4,"靠近金灯，记下归途"],[6,"试着二段跳，飞向上层的枝桠"],[8,"跃过刺蝠，或从上方踩落它"]]},
{name:"回声晶窟",bg:"cave",start:"晶石记得风的方向。展翅，穿过裂谷。",
story:"第二盏灯亮了。风穿过石缝，正往云上去。",
steps:[
[0,455,482,2],[360,315,452,1],[265,240,369,2,'seed'],[233,390,492,0,'bat'],[178,245,395,1],[305,325,470,2,'lamp'],
[555,295,391,0],[184,420,490,2,'thorn'],[235,225,415,1],[300,300,360,2,'bat'],[230,330,473,2,'lamp'],
[383,215,420,1],[241,255,328,0,'seed'],[320,425,465,2,'thorn'],[275,260,412,1,'bat'],[195,345,498,2,'lamp'],
[355,190,401,0],[301,190,330,1],[385,455,402,2,'end']],
branches:[[7,-34,222,165],[7,280,203,173,'seed'],[8,60,215,155]],
hints:[[0,"获得流光　　空中按 Shift 或 X 冲刺，落地恢复","获得流光　　跳起后按双箭头冲刺，落地恢复"],
[1,"二段跳后接冲刺，可以飞得更远"],[2,"迎面冲刺可击散刺蝠，恢复空中冲刺"],[6,"上方有萤火，试着沿着高台穿过晶窟"],
[10,"跳到高处再冲刺，越过裂隙"]]},
{name:"朝云渡",bg:"dawn",start:"最后一阵上升的风，会把灯火送回黎明。",
story:"晨风越过树梢。远处，有一盏灯回应了你。",
steps:[
[0,450,535,0],[533,267,334,2,'seed'],[270,358,445,1,'bat'],[241,386,508,0,'thorn'],[226,345,424,2,'lamp'],
[600,221,286,1],[352,204,384,2],[304,315,498,0,'bat'],[220,205,391,1],[315,338,508,2,'lamp'],
[535,237,292,0],[372,390,470,2,'thorn'],[287,240,386,1,'bat'],[285,335,500,2,'lamp'],
[516,250,325,1,'seed'],[360,245,450,0],[303,210,368,2,'bat'],[350,352,510,2,'lamp'],[1090,300,330,1],[354,485,401,2,'end']],
branches:[[7,-105,228,167,'seed'],[7,210,230,174]],
wind:[1,5,10,14],
hints:[[0,"获得风羽　　按住空格滑翔，进入青色气流乘风上升","按住羽翼滑翔，进入青色气流乘风上升"],
[1,"松开跳跃可快速降落，冲刺能穿过刺蝠"],[4,"在气流里按住跳跃，顺风飞向高台"],[6,"云端还有一条路"],[9,"长按跳跃滑翔，贴近风柱后再次升空"],[17,"双星锁　·　第一环松手后，立刻再按住牵丝"]]}
]
for(const c of chapters){
 let at=0
 c.path=c.steps.map(([gap,w,y,k,tag],i)=>{let x=at+gap;at=x+w;return {i,x,w,y,k,tag,gap}})
 c.width=at
 c.ledges=c.path.concat(c.branches.map(([i,dx,y,w,tag])=>({x:c.path[i].x+dx,y,w,k:1,tag})))
 c.ledges.filter(l=>l.tag==='seed').sort((a,b)=>a.x-b.x).forEach((l,i)=>l.bit=1<<i)
}



// Each row is an authored traversal score, read from left to right.
// A checkpoint precedes every required swing and every instrument puzzle.
const woods:any[]=[
 ['初月径','First Moon','forest',0xffffff,'','林尽头的月门没有通向黎明。门后，有人在敲一口沉入水底的钟。','The Moon Gate opens on deeper night. Beneath the lake, someone rings a bell.'],
 ['沉钟滩','Sunken Bells','forest',0xa5eafa,'u d ^ v l 123 u u b d l t u d ^ v l 213 d t u b d','一声回响，一道年轮。水底传来三次敲击，像是有人在答话。','A ring of light for every note. Three knocks answer from below.'],
 ['折枝谷','Broken Boughs','forest',0xb9dfbc,'^ v b u d l f f u t v s u d f ^ v b l d u f f d t v','折断的枝条上缠着白线。逆着线走，能看见守林者留下的第一段记忆。','White thread winds around a snapped bough. Follow it to a memory of the Keeper.'],
 ['雨刻廊','Rain Dial','cave',0x9bc6ff,'p u d b l ^ p d f u v l 132 d u p v b s d p f u v l 321','石廊里，每一滴水都比前一滴慢了一拍。那是它等人归来的日子。','In this gallery each drop falls a beat later. The Keeper counted the days this way.'],
 ['萤火渡','Ember Ferry','forest',0xffdd99,'b u t d l o u d o b v s ^ f v o d l u b d p v o l 2312','赤色的火种原本是渡船上的灯。它们在等最后一名乘客。','The red embers were lamps on a ferry. They wait for one last passenger.'],
 ['逆流水井','Wellspring','cave',0x9debe4,'w d d u b l w f v t u l p d w v b s d o u w v l 312 u d','风从井底向上吹。萤火说，井下藏着守林人未曾寄出的信。','The well breathes upwards. At its root lie letters the Keeper never sent.'],
 ['灰羽庭','Court of Ash','dawn',0xc8bce6,'u b v o d l b ^ f v b u l 1321 d o b v l p f u b d s u t v o','守林人曾用鹿角托住月亮。它低下头的时候，整个山谷都睡着了。','Once the Keeper held the moon in its antlers. When it bowed, the valley fell asleep.'],
 ['镜湖','Mirror Mere','cave',0xb2ceff,'3212 u d p f v l w v t u d l 2313 f ^ v o b s w v p f d u d','水里有两个影子。一个是你，另一个用角尖在湖面写下了归途。','Two shadows move on the lake. One is yours. The other traces a way home with its antlers.'],
 ['悬日栈道','Hanging Sun','dawn',0xffddb0,'s d f u p d s o v ^ f d l w v b u d h u d p f f v l 2132','两颗星原是一对眼睛。你松开第二根线时，它们同时眨了一下。','Those twin stars were eyes. As the second thread falls slack, both blink.'],
 ['眠根深处','Sleeping Roots','forest',0x90b2ce,'o d u b l 32123 p v f o u l ^ v b w d l 12321 u t d h o v d b l w d','月光照不到最后一枚年轮。捡起它，便能听清那一夜真正发生的事。','The last growth ring lies beyond moonlight. It still holds the sound of that night.'],
 ['鸣潮阶','Tidal Stair','cave',0xd4abfa,'p u f d o l w v p u t d l b o f ^ v h w d t u v l 31213 d p u o','水位在后退。露出的石阶上刻着一句话：别伤害那头鹿。','The tide withdraws. A plea is carved into the steps. Spare the stag.'],
 ['白枝塔','Ivory Spire','dawn',0xffccab,'w f v u b l o p u d t h d w v f ^ v s b d f p u d l 21312 w v o','鹿角上的荆棘缠住了最后一声钟鸣。把它的光送还给它。','Briars around the antlers hold the last peal captive. Send the light back.'],
 ['月蚀前庭','Eclipse','forest',0x9779bf,'32131 o d u b s w d p f u h v o f ^ v l 13213 d t u p b h o d u v','湖水向两侧分开。只有金色的星火能撕开荆棘。看清红色的预兆，再起跳。','The waters part. Only gold can break the briars. Watch for crimson, then leap.'],
 ['守月之鹿','Moon Keeper','forest',0x9980da,'','荆棘开成了花。守林人终于松开鹿角，月亮落回湖心，露出一条通往晶窟的路。','The briars flower. The stag lowers its crown. Moonlight reveals a road to the grotto.'],
 ['遗枝 · 摇篮','Cradle','forest',0xb7ffdf,'u f ^ v b s 231 u d t o f v','记忆之一。幼鹿第一次抬头，误把月亮当成了母亲的灯。','First memory. A fawn mistook the moon for its mother’s lamp.'],
 ['井底 · 家书','Letters','cave',0xc2b3ff,'w v o d p u l 3123 w d b f u v','记忆之二。它在信中写道，若我举起月亮，你就能认出回家的路。','Second memory. If I lift the moon high enough, you will know the way home.'],
 ['暗河 · 告别','Farewell','dawn',0xffc78f,'o b d h u p f v l 13231 w v t u d','最后的记忆。林中只剩一头老鹿，仍在为早已逝去的旅人照亮归途。','Last memory. An old stag lights the path for a traveller who passed long ago.']
]
const glades=[2,5,9], guardian=13
function woodMap(z){
 if(!z)return chapters[0]
 const [, ,bg,hue,line]=woods[z]
 const c:any={bg,hue,path:[],wind:[],hints:[],bridges:[],plates:[],cracks:[],choirs:[],orbs:[]}
 let x=0
 function add(gap,w,y,tag?){
  x+=gap
  const i=c.path.length,l={x,i,gap,w,y,k:(i+z)%3,tag}
  c.path.push(l);x+=w;return l
 }
 if(z===guardian){
  add(0,1060,547);add(65,340,490,'end')
 }else{
  add(0,490,495)
  const prev=()=>c.path.slice(-1)[0]
  function lantern(y=455){if(prev().tag!=='lamp')add(144,345,y,'lamp')}
  for(const token of line.split(' ')){
   const i=c.path.length,y=prev().y,r=(17*i+z*13)%49
   switch(token){
    case 'u':add(146+r,223+r,Math.max(306,y-85));break
    case '^':add(131+r,182+r,Math.max(279,y-139));break
    case 'd':add(189+r,241+r,Math.min(526,y+63));break
    case 'v':add(208+r,240+r,Math.min(530,y+119));break
    case 't':add(141,448,Math.min(511,y+55),'thorn');break
    case 'b':add(154+r,390,Math.min(491,y+40),'bat');break
    case 'f':c.cracks.push(i);add(150+r,182+r,Math.max(315,y-42));break
    case 'l':lantern();break
    case 'p':c.plates.push(i);add(142,388,Math.min(495,y+42));add(205,247,Math.min(505,y+4));break
    case 'o':c.orbs.push(i);add(149,457,Math.min(487,y+52));break
    case 's':case 'h':{
     const twin=token==='h'
     lantern(twin?510:355)
     c.bridges.push([prev().i,twin])
     add(twin?1090:565,300,twin?330:450)
     break
    }
    case 'w':{
     add(150,325,Math.min(512,y+95))
     c.wind.push(c.path.length);add(535,267,313)
     break
    }
    default:{
     if(!/^[123]+$/.test(token))throw Error('Bad melody')
     lantern()
     const design=[
      [[106,242,422],[133,162,333],[115,207,445]],
      [[119,183,394],[97,256,486],[136,168,380]],
      [[129,171,457],[114,212,370],[104,245,302]],
      [[115,235,353],[127,176,454],[102,193,398]]
     ][(z+c.choirs.length)%4]
     const bells=design.map(shape=>add(shape[0],shape[1],shape[2]))
     c.choirs.push({bells,code:token,end:x+45})
     add(126,330,455,'lamp')
    }
   }
  }
  add(146,445,475,'end')
 }
 c.width=x;c.ledges=c.path
 return c
}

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
 s.hookReady=ready||!!s.attached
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
// Chapter I state is independent of the three legacy chapter slots.
const woodTitle=z=>woods[z][en?1:0]
const memoryCount=()=>count(data.memories)
const pulseKey=()=>touch?tr('扇刃键','Blade'): 'F'
function resetWood(s){
 s.pulse=0;s.rest=0;s.haloInk?.clear()
 for(const q of s.c.choirs||[])q.played=q.bells[0].i<s.cp?q.code.length:0
 if(s.stag){
  const a=s.stag
  for(const p of a.shots)p.img.destroy()
  Object.assign(a,{shots:[],thorn:null,recoilUntil:0,life:6,turn:0,wait:2.5,inv:0,age:0})
  a.mask.visible=true;a.aura.visible=true
 }
}
function setupWood(s){
 const c=s.c
 s.haloInk=s.add.graphics().setDepth(12)
 s.chimes=[]
 s.bg.setTint(c.hue)
 const mist=s.add.graphics().setDepth(1).setScrollFactor(0)
 if(preview)mist.visible=false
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
 if(s.z===guardian&&(!campaign||s.c.moon))makeStag(s)
}
function ward(s,x,color){
 const g=s.haloInk
 if(preview)sealArt(s,x,s.stag?tr('弹反金光','Parry gold'):tr('按住跳跃','Hold jump'))
 g.lineStyle(24,color,.13).lineBetween(x,0,x,720).lineStyle(2,color).lineBetween(x,0,x,720)
 for(let y=0;y<740;y+=66)g.strokeCircle(x,y+(s.elapsed/32)%66,7)
 if(s.b.center.x>x-24&&s.b.center.x<x+65){
  const vy=s.b.velocity.y;s.b.reset(x-25,s.b.center.y);s.b.setVelocity(0,vy)
 }
}
function echoes(s,t,dt){
 const b=s.b,x=b.center.x,y=b.center.y,g=s.haloInk
 g.clear()
 const fire=s.useDevice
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
   if(!q.optional)ward(s,q.end,0xefa2fc)
   if(!q.taught){q.taught=true;s.tip(q.optional?tr('可选 · 依次敲钟，或直接走向月门','Optional bells. You may go straight to the gate.'):tr('依上方顺序，站到对应石钟下按 ','Stand at each bell in the order above. Press ')+pulseKey(),5000)}
  }
 }
 for(const k of s.chimes)k.radiance.alpha=+k.q.code[k.q.played]===k.j+1?.74+.2*Math.sin(t*6):.23
 for(const i of s.c.orbs){
  const l=s.c.path[i],p=l.core
  if(l.open||Math.abs(p.x-x)>940)continue
  p.y=l.y-105+Math.sin(t*3)*22
  g.lineStyle(2,0xffba6c,.85).strokeCircle(p.x,p.y,33+Math.cos(4*t)*4)
  if(s.useDevice&&Math.hypot(p.x-x,p.y-y)<201){
   l.open=true;p.visible=false;burst(s,p.x,p.y,25,0xffbf5d);bell()
  }else{
   ward(s,p.x+55,0xff7557)
   if(x>p.x-390&&x<p.x+80)clue=pulseKey()+tr('　震碎火种','   Break the ember')
  }
 }
 if(s.stag)clue=keeperFight(s,t,dt)
 if(field('clue').textContent!==clue)field('clue').textContent=clue
}

function woodHelp(z){
 if(z===3||z===7||z===10)return regions[regionOf(z,0)].title[en?1:0]+tr('　·　留意地面制动距离','  ·  Watch your stopping distance.')
 if(z===guardian)return tr('守月之鹿　·　靠近的金光用回响反弹，跳过红刺','Moon Keeper   ·   Echo near gold. Leap over red.')
 if(z===1)return pulseKey()+tr(' 释放回响　·　站到石钟下，依次敲响',' to echo. Stand at the bells and play the sequence.')
 if(z===2)return tr('裂台变红前起跳，蓄力斩可击落刺蝠','Jump before the ledge breaks. Charge a strike against bats.')
 if(z===5||z===15)return tr('风井里按住跳跃，借风向上','Hold jump in the blue current to rise.')
 return woodTitle(z)+'　·　'+pulseKey()+tr(' 释放回响',' for Echo')
}

// The keeper is drawn from paired antlers, enamel plates and a suspended moon.
function makeStag(s){
 const mask=s.add.graphics().setDepth(7)
 const aura=glow(s,857,298,565,0x77f9ff,.7).setDepth(4)
 s.stag={mask,aura,shots:[]}
 const line=(points,c,w)=>mask.lineStyle(w,c,1).strokePoints(points.map(([x,y])=>({x,y})),false)
 const poly=(points,c)=>mask.fillStyle(c,1).fillPoints(points.map(([x,y])=>({x,y})),true)
 for(const r of [148,154,189])mask.lineStyle(1,0xffdc91,.53).strokeCircle(0,-24,r)
 for(const k of [-1,1]){
  const flip=pts=>pts.map(([x,y])=>[k*x,y])
  const branch=pts=>{line(flip(pts),0x153651,15);line(flip(pts),0xe6b979,8);line(flip(pts),0xfff0bd,3)}
  branch([[34,-45],[67,-88],[130,-119],[170,-166],[179,-215]])
  branch([[90,-99],[89,-149],[63,-190],[61,-216]])
  branch([[137,-127],[135,-175],[116,-206]])
  branch([[166,-163],[208,-175],[234,-209]])
  for(const [x,y] of [[61,-216],[179,-215],[116,-206],[234,-209],[93,-98],[170,-166]]){
   mask.fillStyle(0xf8a476).fillCircle(k*x,y,7).fillStyle(0xffffcc).fillCircle(k*x,y,4)
   poly(flip([[x,y],[x+14,y-18],[x+19,y-19],[x+15,y-7]]),0xafefcd)
  }
  poly(flip([[46,-42],[150,-76],[111,-19],[48,5]]),0x356875)
  poly(flip([[54,-30],[131,-63],[103,-30],[58,-7]]),0xffcf8c)
  poly(flip([[0,-76],[60,-52],[82,15],[46,49],[18,123],[0,132]]),0x0c203a)
  poly(flip([[0,-72],[56,-48],[73,6],[30,-9],[0,92]]),0xa7e2d6)
  poly(flip([[0,-72],[30,-22],[0,98]]),0xfff0c8)
  poly(flip([[61,27],[20,54],[8,117],[43,52]]),0x508c92)
  poly(flip([[65,8],[23,20],[41,25]]),0xffc776)
  line(flip([[62,41],[94,93],[51,148]]),0xffdf9e,2)
  mask.fillStyle(0xffdf9e).fillCircle(k*51,148,4)
 }
 poly([[0,-57],[13,-34],[0,-7],[-13,-34]],0x257382)
 mask.fillStyle(0xfff5b3).fillCircle(0,-32,6)
}
function keeperFight(s,t,dt){
 const a=s.stag,b=s.b,x=b.center.x,y=b.center.y,g=s.haloInk
 if(!a.life)return tr('荆棘已散　·　走向右侧月门','The thorns fall away. Enter the Moon Gate.')
 a.inv-=dt;a.age+=dt;a.wait-=dt
 const phase=a.life>4?0:a.life>2?1:2
 const sx=841+Math.cos(t*1.6)*41,sy=285+Math.sin(t*2)*21
 a.mask.setPosition(sx,sy).setRotation(Math.sin(t*1.5)*.038)
 a.aura.setPosition(sx,sy).setTint([0x74fff2,0xffbc63,0xf98794][phase])
 ward(s,715,0xffaf6a)
 if(campaign)moonAct(s,a,phase,sx,sy,t)
 const next=['GR','RGRG','RGRRG'][phase][a.turn%[2,4,5][phase]]
 const gold=next==='G',tone=gold?0xffdd69:0xff4b6b
 if(a.wait<1.04){
  g.lineStyle(4,tone,1).strokeCircle(sx,sy+97,20+42*a.wait)
  g.lineStyle(2,tone,.64).lineBetween(0,gold?499:535,828,gold?499:535)
 }
 if(a.wait<=0){
  if(campaign&&phase>0&&!gold)a.thorn={x:clamp(x,65,645),start:a.age}
  const yy=gold?499:531
  const p={x:819,y:yy,gold,v:-(gold?323:373)-phase*47,back:false,img:glow(s,819,yy,117,tone,.96).setDepth(9)}
  a.shots.push(p);a.turn++;a.wait=[2.45,2.06,1.76][phase]
 }
 for(const p of [...a.shots]){
  p.x+=p.v*dt
  if(p.back)p.y+=(sy-p.y)*dt*6
  p.img.setPosition(p.x,p.y)
  const d=Math.hypot(x-p.x,y-p.y)
  const color=p.gold?0xffdb73:0xff426a
  g.fillStyle(color,1).fillCircle(p.x,p.y,21).fillStyle(0xffffd9).fillCircle(p.x,p.y,11)
  if(p.gold)g.lineStyle(2,color,.88).strokeCircle(p.x,p.y,32)
  else for(let i=-1;i<=1;i++)g.fillStyle(color).fillTriangle(p.x+i*16-10,p.y,p.x+i*16,p.y-40,p.x+i*16+10,p.y)
  const remove=()=>{p.img.destroy();a.shots.splice(a.shots.indexOf(p),1)}
  if(p.back){
   if(p.x>=sx){
    remove();a.recoilUntil=a.age+.5;a.life--;s.helpTimer=0;burst(s,sx,sy,36,0xffefa1,190);bell();s.cam.shake(110,.004)
    if(!a.life){
     if(preview)tune(s.c.theme.music)
     for(const ball of a.shots)ball.img.destroy()
     a.shots=[];a.mask.visible=a.aura.visible=false
     s.cam.flash(670,251,241,188);break
    }
   }
  }else if(p.gold&&d<199&&s.parry>0){
   s.parry=0;tag(s,tr('弹反！','PARRY!'),'#fff092');p.back=true;p.v=882;fx(580,1280,.33)
  }else if(d<(p.gold?43:58)){
   remove()
   hurt(s);if(s.dying)break
  }else if(p.x<-60)remove()
 }


 if(a.inv>0)g.lineStyle(3,0xff8167,.75).strokeCircle(x,y,45)
 return tr('金光按 ','Gold   ')+pulseKey()+tr(' 反弹　·　红刺跳过',' to parry   ·   Jump over red')
}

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

// Material, brake acceleration (px/s²), visible top inside the atlas cell.
const surfaces:[string,string,number,number][]=[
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
function setupFight(s){
 s.maxHP=100+(s.stag?memoryCount()*20:0)
 s.mark=s.add.graphics().setDepth(11)
 s.label=s.add.text(0,0,'',{font:'bold 15px "Microsoft YaHei",sans-serif',padding:{x:9,y:4},backgroundColor:'#061d31dc',color:'#ffe7ae'}).setOrigin(.5,1).setDepth(17)
 s.gifts=[];s.bird=null
 if(s.trial){
  s.bird={img:s.add.image(1200,240,'bat').setDepth(8).setDisplaySize(251,157),aura:glow(s,1200,240,305,0xff6666,.78).setDepth(6)}
 }
 field('bossline').hidden=true
 field('intro').hidden=true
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
 field('bossline').hidden=true;field('intro').hidden=true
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
const boons:[string,string,string,number][]=[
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
      if(preview){tune(s.c.theme.music);field('clue').textContent=''}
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
  field('intro').innerHTML=woodTitle(s.z)+'　/　'+String(s.z+1).padStart(2,'0')+'<br><b>'+wardens[s.z][en?1:0]+'</b>'
  field('intro').hidden=false
  s.cam.shake(180,.003)
 }
 if(x>1324||x<471){const vy=b.velocity.y;b.reset(clamp(x,474,1322),b.center.y);b.setVelocity(0,vy)}
 if(a.phase==='intro'){
  a.clock-=dt
  const u=clamp(1-a.clock/2.35,0,1)
  a.img.setPosition(1310-476*u,98+288*u+42*Math.sin(u*Math.PI))
  a.img.setDisplaySize(251-37*u,136+18*Math.sin(u*52))
  if(a.clock<=0){
   field('intro').hidden=true;a.phase='fight';a.clock=0;a.origin=834
   s.tip(preview&&s.z===2?hintFor(s):s.z===6?tr('铠钳挥出浪潮时起跳，落地近身蓄力','Jump the wave, then charge at close range.'):s.z===9?tr('冰柱会锁定脚下，横移避开再回身出招','Step out of the marked lane. Turn and strike.'):tr('面向它，蓄力至金色再松手。看见红线就侧移！','Face it. Release at gold. Dodge when the red line appears!'),4100)
  }
 }else{
  a.age+=dt;a.hit-=dt;a.clock+=dt
  if(s.z!==2)warden(s,dt)
  else if(preview)huntAshwing(s,a,dt)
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
}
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
function density(){return data.reduced?.16:[.35,.65,1][data.quality]}
function climate(s){
 const {theme,region}=s.c
 s.bg.setTint(s.c.hue)
 const g=s.add.graphics().setDepth(3).setScrollFactor(0)
 const motes=Array.from({length:47},(_,j)=>({x:rand(0,1280),y:rand(0,760),k:rand(.55,1.65),a:j*3.71}))
 return t=>{
  g.clear()
  if(data.reduced)return
  for(let i=0;i<motes.length*density();i++){
   const p=motes[i]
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

function previewRoom(s){
 const x=s.b.center.x
 const idx=s.trial?s.trialWon?4:3:(s.c.plan.rooms||[0]).filter(v=>v<=x).length-1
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
function initTrail(s,ring?){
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
  const w:any={i,l,x,y,count,foes,automatic,edge:l.x+l.w-26,guards:[],rings:[]}
  if(!automatic){
   w.pic=s.add.image(x,y,'lamp').setDepth(6).setDisplaySize(79,108)
   w.aura=glow(s,x,y-13,188,0xffa92f,.9).setDepth(7)
  }
  s.wicks.push(w)
  for(let n=0;n<count;n++){
   ring(i,[248,766,1284][n],[192,104,145][n])
   const a=s.rings.slice(-1)[0];a.wick=w;a.slot=n;w.rings.push(a)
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
 const reduced=data.reduced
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
 field('clue').textContent=phase==='rest'&&!a.spent?tr('收翼 · 蓄力反击','Wings folded · Strike'):phase==='lock'?tr('已锁定 · 横移躲开','Locked · Move aside'):tr('护盾开启','Shielded')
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
 dialog(name,tr(hint,english),
  [[tr('上一页','Previous'),()=>folio((page+3)%4,backToMap)],[tr('下一页','Next'),next],[tr('返回选关','Return'),backToMap]],
  tr('守卫图鉴','Guardians')+'   ✦   '+(page+1)+' / 4',backToMap)
 menu.portrait=key
}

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
 return t=>{for(let i=0;i<a.length;i++){
  const {img,x,y,v,w}=a[i]
  img.visible=i<a.length*density()
  if(!img.visible)continue
  if(data.reduced)t=0
  img.setPosition((x+Math.sin(t*v+x)*w+t*v*8)%1280,y+Math.sin(t*v+y)*w)
  img.alpha=.48+.43*Math.sin(t*v*2+x)
 }}
}
function burst(s,x,y,num,col=0xffd982,speed=80){
 for(let i=0;i<Math.ceil(num*(data.reduced?.2:[.35,.65,1][data.quality]));i++){
  let p=mote(s,x,y,rand(10,32),col).setDepth(15),a=rand(0,6.28),v=rand(speed*.25,speed)
  s.tweens.add({targets:p,x:x+Math.cos(a)*v,y:y+Math.sin(a)*v-15,alpha:0,scale:0,duration:rand(270,650),ease:'Quad.easeOut',onComplete:()=>p.destroy()})
 }
}
class Trail extends Stage {
 [key:string]:any
 create({i,cp,z=0,trial=false}){
  level=this
  Object.assign(this,{z,trial,trialWon:false,stag:null,chimes:[],idx:i,c:preview?previewRoute(z,trial):buildRoute(z,i,trial),cp,fromSave:cp>0,elapsed:0,falls:0,objects:[],winds:[],seen:new Set(),cool:0,dying:0,leaving:0,face:1,wasGround:false,trail:0,lastCount:-1})
  const c=this.c
  this.bg=this.add.image(0,0,c.bg).setOrigin(0).setDisplaySize(1710,962).setScrollFactor(0)
  this.add.rectangle(640,360,1280,720,0x031932,[.24,.31,.24][i]).setScrollFactor(0)
  this.air=fireflies(this,36);this.weather=climate(this)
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
  for(let l of c.ledges)this.ledge(l)
  for(let j of c.wind||[])this.wind(c.path[j])
  this.cam.fadeIn(720,2,20,43)
this.b=new Motion()
  this.hero=this.add.image(0,0,'m0').setOrigin(.5,.835).setDepth(10)
  this.light=glow(this,0,0,128,0xffb133,.53).setDepth(8)
  this.shadow=this.add.ellipse(0,0,60,9,0x021721,.49).setDepth(7)
  makeMechanisms(this);populate(this);setupFight(this);this.firefly=null;this.finale=this.sunrise=false;if(campaign)placeFirefly(this);this.resetAtLamp()
  ui('play')
field('clue').textContent='';this.tip(hintFor(this));scenery(this,0,0)
  this.renderHero(0)
 }
 ledge(l){
  const {x,y,w,k,tag}=l,mid=x+w/2
  const id=l.material=this.c.plates?.includes(l.i)?5:this.c.theme.mat
  const count=preview?Math.ceil(w/475):w>800?3:1,span=w/count
  const tile=j=>this.add.image(x+span*(j+.5),y,'ledge'+id).setOrigin(.5,surfaces[id][3]).setDisplaySize(span*(count===1?1.067:1.16),clamp(span*.50,81,209)).setDepth(4)
  const land=tile(0)
  for(let j=1;j<count;j++)tile(j).setFlipX(j===1)
  const floor={body:{enable:true}}
  l.land=land;l.floor=floor;l.tint=[0xffffff,0xc6beff,0xffdfb8][this.idx]
  if(!tag)return
  let o:any={l,x:mid,y,tag}
  if(tag==='seed'){
   if(data.seeds[this.idx]&l.bit)return
   o.y=y-63
   o.img=this.add.image(mid,o.y,'gem').setDisplaySize(62,62)
   o.aura=glow(this,mid,o.y,134,0xffb118,.82).setDepth(5)
   o.ring=this.add.ellipse(mid,o.y,52,62,0xffed91,.15).setDepth(6)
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
 tip(msg,life=3300){this.hint=msg;this.hintTime=life}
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
     this.leaving=1.06;bell()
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
  let bob=!data.reduced&&!air&&run?Math.sin(t*38)*2:0
  this.hero.setTexture('m'+idx).setDisplaySize(size,size+(idx===0&&!data.reduced?Math.sin(t*3)*3:0)).setFlipX(this.face<0)
   .setPosition(x-this.face*(idx?12:5),y+bob+(idx===4?-1:idx===3?-6:0))
  if(this.casting){
   const u=Math.min(1,this.charge/.32)
   this.hero.setAngle(-this.face*12*u+(campaign?Math.sin(this.aim)*this.face*27:0)).setDisplaySize(size+6*u,size-12*u)
   this.light.setTint(u<1?0x7cfbff:0xffc55e).setAlpha(.54).setDisplaySize(155+30*Math.sin(23*t),160)
  }else{
   const lean=air?clamp(b.velocity.y/88,-9,9):run?4:0
   this.hero.setAngle(data.reduced?0:this.face*lean)
   this.light.setTint(0xffb133).setAlpha(.53).setDisplaySize(128,128)
  }
  this.light.setPosition(x,y-30)
  this.shadow.setPosition(x,y+1).setVisible(!air)
  if(!data.reduced&&this.trail<t&&(run||air)){
   this.trail=t+(this.dashing>0?.012:.055)/density()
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
  this.hintTime-=delta; battleHUD(this)
 }
}
campaignRestore()
function language(){
 en=!en;data.language=en?'en':'zh';save()
 if(level)level.tip(hintFor(level))
}
function start(){enterStory(data.active===0?data.stage:'C1-01',data.active===0?data.checkpoint:0,!!data.duel)}
function controls(){
 dialog(tr('操作指南','Controls'),touch?tr('拖动左侧摇杆移动，按羽翼起跳。轻点扇刃点灯、敲钟或弹反金光。按住扇刃，用摇杆瞄准，变金后松手。按住牵丝摆荡，松手换环。','Move with the stick. Tap Jump to leap. Tap Blade to light or parry. Hold Blade and aim with the stick, release on gold. Hold Tether to swing, release to change rings.'):tr('A / D 移动，空格跳跃，Shift 冲刺，长按空格滑翔。按住 E 摆荡，松手换环。轻点 F 点灯、敲钟或弹反金光。按住 F，WASD 瞄准，变金后松开。R 回灯，Esc 暂停。','A / D move. Space jumps or glides. Shift dashes. Hold E to swing. Tap F to light or parry. Hold F and aim with WASD, release on gold. R retries. Esc pauses.'),
 [[tr('返回','Return'),toHome]],profileTitle(),toHome)
}
return {
 get level(){return level},get state(){return state},get menu(){return menu},
 get track(){return track},get en(){return en},get touch(){return touch},
 get keys(){return held},get stick(){return [stickAxis,stickY]},
 data,hud,tr,language,controls,start,save,pause,toHome,stageTitle,
 map:()=>campaignMap(toHome),settings:()=>options(toHome),
 quit:()=>dialog(tr('退出游戏？','Quit Game?'),bookTitle(),[[tr('取消','Cancel'),toHome],[tr('确认退出','Quit'),()=>{save();ui('stopped');host.quit?.()}]],profileTitle(),toHome),
 key(k,on){
  if(state!=='play')return
  if(on&&!held[k])pressed[k]=true
  held[k]=on
 },
 joystick(x,y){stickAxis=x;stickY=y},
 step(){
  if(state!=='play')return
  const s=level
  if(!s.dying&&!s.leaving)s.b.step(s.c.width,s.c.ledges)
  s.advance(1000/60)
  s.update(s.elapsed,1000/60)
 },
}
}
