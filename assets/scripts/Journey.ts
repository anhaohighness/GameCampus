import { braced, ranked, rankTips, coordinate, fauna, facing, scatter, resetEnemy, stagger, stepEnemy } from './Fauna'
// Homeward simulation. Only the presentation adapter imports cc.
// Positions use campaign pixels. Input, timers and combat advance at 60 Hz.
import { Explore } from './Explore'
import { Motion } from './Motion'
import { createEncounter, encounters } from './Encounter'
import { Stage, woodDoor, drawFracture, Passage, gait, tickBody, flurry } from './Stage'

import { readProgress, writeProgress } from './Progress'

export function createJourney(host, story, routes) {
const campaign=true,preview=true,revision='homeward-2'
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),rand=(a,b)=>a+(b-a)*Math.random()
const count=n=>(n&1)+((n>>1)&1)+((n>>2)&1)
const data:any={zone:0,memories:0,active:-1,checkpoint:0,seeds:[0,0,0],muted:false,heartbeat:true,volume:.8,reduced:false,quality:2,shake:true,
 leftHand:false,floating:false,largeButtons:false,tiltLevel:1,deadZone:1}
let persistent=true,readBlocked=false,backupFailed=false
const defaults={...data}
function loadProgress(){
 let snapshot
 try{snapshot=readProgress(host,routes)}catch{readBlocked=true;return}
 readBlocked=false
 for(const k of Object.keys(data))delete data[k]
 Object.assign(data,defaults)
 if(!snapshot)return
  Object.assign(data,snapshot)
  for(const key of ['leftHand','floating','largeButtons'])data[key]=data[key]===true
  for(const key of ['tiltLevel','deadZone'])if(![0,1,2].includes(data[key]))data[key]=1
  if(!Number.isFinite(data.volume))data.volume=.8
  data.volume=clamp(data.volume,0,1)
  if(![0,1,2].includes(data.quality))data.quality=2
}
loadProgress()
function save(){
 if(readBlocked)return
 try{
  const status=writeProgress(host,routes,data)
  if(status!=='unchanged')backupFailed=status==='primary-only'
  persistent=true
 }catch{persistent=false}
}
let en=data.language==='en',touch=host.touch
const tr=(zh,english)=>en?english:zh
let state='home', level=null, menu=null,held:Record<string,boolean>={},pressed:Record<string,boolean>={},stickAxis=0,stickY=0
let track=0
function tune(i){track=i}
function fx(f,end,len=.18,vol=.047,delay=0,type='sine'){host.fx?.(f,end,len,vol,delay,type)}
function bell(){fx(880,882,1,.055);fx(1320,1318,1.2,.035,.09);fx(1760,1764,1.25,.026,.2)}
function profileTitle(){return tr('星归','Homeward')}
const hud={clue:'',intro:''}
const logPreview=(..._ignored:unknown[])=>{}
// Interrupted input must never reach the release-to-strike branch.
function cancelAttack(){
 delete held.pulse
 delete pressed.pulse
 if(!level)return
 level.casting=level.chargeReady=false
 level.charge=0
 if(level.area)level.area.charge=0
}
function clearKeys(){
 stickAxis=stickY=0;held={};pressed={};cancelAttack()
 if(!level)return
 level.buffer=0
 if(level.area)level.area.buffer=0
 level.passage?.clearJumpBuffer()
}
function ui(next){state=next;menu=null;clearKeys()}
function dialog(title,body,buttons,sub='',cancel){
 ui('modal')
 menu={title,body,buttons,sub,cancel:cancel||buttons[buttons.length-1][1]}
}
function credits(){
 dialog(tr('舞星','The Dancing Star'),
  tr('人心中还须有混沌，才能生出一颗起舞的星。','One must still have chaos within to give birth to a dancing star.'),
  [[tr('返回','Return'),toHome]],tr('配 乐　 ·　 雨 眠 之 地','Music   ·   Where the Rain Sleeps'),toHome)
 menu.kind='credits'
 menu.quote='„Man muss noch Chaos in sich haben,\num einen tanzenden Stern gebären zu können.“'
 menu.source=tr('尼采《查拉图斯特拉如是说》序言，第五节','Friedrich Nietzsche · Thus Spoke Zarathustra · Prologue, § 5')
}
function finishVisit(){
 if(!data.returnSave)return
 Object.assign(data,data.returnSave)
 delete data.returnSave
 save()
}
function loadWarning(){
 const retry=()=>{
  loadProgress()
  if(readBlocked)return loadWarning()
  en=data.language==='en';campaignRestore();toHome()
 }
 dialog(tr('未能读取存档','Save unavailable'),
  tr('请重试读取，或临时游玩。临时进度不会写入，返回主界面可重新读取。','Retry or play without saving. Return to the title screen to retry.'),
  [[tr('重新读取','Retry'),retry],[tr('临时游玩','Play offline'),()=>ui('home')]],profileTitle(),retry)
}
function toHome(){finishVisit();ui('home');level=null;tune(0);if(readBlocked)loadWarning()}
function chooseTrail(id,back){
 if(!data.cleared.includes(id))return enterStory(id)
 const c=routes[id]
 const cancel=()=>campaignMap(back)
 const visit=(turn=null)=>{
  if(!data.returnSave){
   data.returnSave={}
   for(const key of ['active','zone','stage','checkpoint','lantern','duel','feather','pendingPass','passStep','visit']){
    data.returnSave[key]=data[key]??null
   }
  }
  const lamp=turn?turn.lamp:c.explore.start
  data.lantern=c.checkpoints[c.steps.slice(0,lamp).filter(a=>a[3]==='lamp').length]
  data.visit=turn?null:{id,at:0,keys:[],dew:false}
  data.passStep=0;data.pendingPass=turn?data.lantern:null
  data.feather=data.cleared.includes('C1-03')
  enterStory(id,lamp)
 }
 const challenge=()=>{
  const again=()=>chooseTrail(id,back)
  const names={night:['暗夜寻灯','Lanterns'],shaft:['深井缓降','Deep well'],collapse:['裂台逃生','Collapse'],gust:['逆风攀登','Updraft'],pursuit:['巨兽追逐','Pursuit'],gear:['齿轮钟楼','Clockwork'],flood:['涨潮','Rising tide'],thorn:['荆棘回廊','Thorns'],thread:['空中牵丝','Silk'],mirror:['镜中岔路','Mirage']}
  dialog(stageTitle(id),tr('完成或退出后恢复原进度','Your journey resumes after the crossing.'),[
   ...c.course.turns.map((t,i)=>[(i+1)+' · '+names[t.mode][en?1:0],()=>visit(t)]),
   [tr('返回','Back'),again]
  ],tr('换层挑战','Crossings'),again)
 }
 dialog(stageTitle(id),tr('回访和换层挑战结束后恢复原进度。','Visit a fork or a crossing, then resume your journey.'),[
  [tr('回访岔路','Visit fork'),()=>visit()],
  [tr('换层挑战','Crossings'),challenge],
  [tr('从头重玩','Replay'),()=>enterStory(id)],
  ...(encounters[id]?[[tr('守卫练习','Practice guardian'),()=>practiceMenu(id,()=>chooseTrail(id,back))]]:[]),
  [tr('返回','Back'),cancel]
 ],c.explore.name[en?1:0],cancel)
}
// Drills own a temporary scene. The campaign level, its checkpoint and any
// active visit remain untouched, even if the OS saves during the fight.
const drillNames=[['完整对战','Full battle'],['第二阶段','Second form'],['狂暴光潮','Enrage']]
function drillTime(frames){return (frames/60).toFixed(2)+tr(' 秒',' s')}
function drillName(id){return encounters[id].row===3?tr('守月之鹿','Moon Keeper'):wardens[storyBook[id][0]][en?1:0]}
function practiceMenu(id,back){
 if(!encounters[id]||!data.cleared.includes(id))return
 const previous=level,score=track,labels={...hud}
 const pick=()=>{
  level=previous;tune(score);Object.assign(hud,labels)
  dialog(drillName(id),tr('随时重试，不改变主线进度。仅记录无辅助最佳用时。','Retry freely. Campaign progress stays put. Only unassisted wins set records.'),[
   ...drillNames.map((name,tier)=>{
    const key=id+'-'+tier,best=data.practiceBest[key]
    const launchDrill=()=>{
     const trial=encounters[id].row!==3
     const scene=new Trail()
     scene.drill={id,tier,key,frames:0,hits:0,pick,retry:launchDrill}
     scene.create({i:0,cp:0,z:storyBook[id][0],trial})
    }
    return [name[en?1:0]+(best?'  ·  '+drillTime(best):''),launchDrill]
   }),[tr('返回','Back'),back]
  ],tr('守卫练习','Guardian practice'),back)
 }
 pick()
}
function practiceResult(s){
 const {frames,hits,key,id,tier,retry,pick}=s.drill
 const record=!s.assisted&&frames>0&&(!data.practiceBest[key]||frames<data.practiceBest[key])
 if(record){data.practiceBest[key]=frames;save()}
 const title=s.assisted?tr('辅助练习完成','Assisted win'):record?tr('新的最佳用时','Personal best'):tr('练习完成','Practice complete')
 dialog(title,drillTime(frames)+'   ·   '+(hits?tr('受击 ','Hits taken ')+hits:tr('无伤','No hits')),[
  [tr('再战一次','Retry'),retry],[tr('选择阶段','Choose phase'),pick]
 ],drillName(id)+'   ·   '+drillNames[tier][en?1:0],pick)
}
function regionMap(s){
 const back=()=>{resume();pause()}
 const plan=s.c.plan.explore
 const record=data.explored[s.c.stageID]||{seen:[]}
 const zone=s.area?.plan.cellRoom?s.area.plan:plan
 const chart=s.area?.plan.cellRoom?s.area.ctx.record:record
 dialog(zone.name[en?1:0],tr('金色为当前位置，青色为已探索，空心为相邻未知落点','Gold · here     Mint · visited     Outline · unexplored'),[
  [tr('继续旅程','Resume'),resume],[tr('返回','Back'),back]
 ],stageTitle(s.c.stageID),back)
 menu.chart={plan:zone,record:chart,at:s.area?.run.at}
}
function launch(i,cp,keepZone,practice=false){
 const z=data.zone,trial=!!(practice&&wardens[z])
 data.duel=trial||!!(practice&&z===guardian)
 if(data.duel)data.lantern=null
 data.active=0;data.checkpoint=cp;save()
 tune(z===guardian&&data.duel?2:storyBook[data.stage][1]%2)
 const scene=new Trail()
 scene.create({i:0,cp:trial?0:cp,z,trial})
}
function resume(){
 ui('play')
 // Keep the existing arc and remaining time. A cleared input is not an intentional launch.
 level.awaitHook=!!(level.attached||level.passage?.tethered||level.area?.tethered)
}
function pause(){
 if(state!=='play')return
 const s=level
 if(s.drill){
  const d=s.drill
  return dialog(drillName(d.id),drillTime(d.frames)+tr('  ·  受击 ','  ·  Hits taken ')+d.hits,[
   [tr('继续练习','Resume'),resume],[tr('重新开始','Retry'),d.retry],
   [tr('选择阶段','Choose phase'),d.pick],[tr('设置','Options'),()=>options(()=>{resume();pause()})]
  ],drillNames[d.tier][en?1:0],resume)
 }
 dialog(tr('暂歇','Paused'),s.area?s.area.name+' · '+s.area.plan.hint[en?1:0]:s.passage?tr('跟随金光换层，在门前按交互键进入','Follow the lights. Miss a jump to retry the last landing.'):s.oriented(hintFor(s)),[
 [tr('继续旅程','Resume'),resume],
 [tr('回到灯旁','Return to Lantern'),()=>{resume();s.revive(true)}],
 s.hunt&&data.visit?[tr('返回岔路','Return to fork'),()=>{resume();s.hunt=null;s.cp=data.checkpoint;s.resetAtLamp()}]:
 s.c.plan.explore?[tr('区域地图','Area map'),()=>regionMap(s)]:
 [tr('重看提示','Show Hint'),()=>{resume();s.tip(hintFor(s))}],
 [tr('战役地图','Campaign'),()=>campaignMap(resume)],
 [tr('设置','Options'),()=>options(()=>{resume();pause()})],
 [tr('返回主界面','Main Menu'),toHome]],stageTitle(s.c.stageID),resume)
}
function inputOptions(cancel,selected=0){
 const buttons=[]
 const add=(name,key,choices=null)=>{
  const index=buttons.length
  const value=choices?choices[data[key]]:data[key]?tr('开','On'):tr('关','Off')
  buttons.push([name+'   '+value,()=>{
   data[key]=choices?(data[key]+1)%choices.length:!data[key]
   save();inputOptions(cancel,index)
  }])
 }
 if(touch){
  add(tr('左手按键','Left-handed'),'leftHand')
  add(tr('浮动摇杆','Floating stick'),'floating')
  add(tr('大按键','Larger buttons'),'largeButtons')
  add(tr('体感镜头','Motion camera'),'tiltLevel',[tr('关','Off'),tr('轻','Low'),tr('强','High')])
 }
 add(tr('手柄死区','Stick dead zone'),'deadZone',['10%','18%','28%'])
 buttons.push([tr('手柄指南','Gamepad guide'),()=>padGuide(()=>inputOptions(cancel,buttons.length-2))])
 buttons.push([tr('返回','Back'),cancel])
 dialog(tr('操控设置','Input'),touch?'':tr('摇杆漂移时可调高手柄死区。','Raise the dead zone if your stick drifts.'),buttons,
  touch&&data.reduced?tr('减少动态效果已关闭体感镜头','Motion camera disabled by Reduced motion'):profileTitle(),cancel)
 menu.selected=selected
}
function padGuide(cancel){
 dialog(tr('手柄指南','Gamepad'),tr('左摇杆或方向键移动和选项。下键跳跃或确认，左键扇刃、弹反或进门，右键冲刺或返回，上键星翎。右肩键牵丝，开始键暂停。','Move and navigate with the stick or D-pad. South jumps or confirms, West attacks or enters, East dashes or backs out, North uses Wings. R1 tethers. Start pauses.'),[[tr('返回','Return'),cancel]],profileTitle(),cancel)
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
 [tr('濒危心跳','Heartbeat')+'   '+flag('heartbeat'),toggle('heartbeat')],
 [tr('操控设置','Input'),()=>inputOptions(()=>{options(cancel);menu.selected=6})],
 [tr('返回','Back'),cancel]],profileTitle(),cancel)
}
function campaignMap(cancel){
 dialog(tr('战役地图','Campaign'),'',[[tr('返回','Back'),cancel],[tr('林野图鉴','Field Guide'),()=>bestiary(undefined,()=>campaignMap(cancel))],[tr('守卫图鉴','Guardians'),()=>folio(0,()=>campaignMap(cancel))],[tr('来路','Journal'),()=>storyLog(()=>campaignMap(cancel))]],bookTitle(),cancel)
 menu.cards=[0,1,2].flatMap(i=>[...mainKeys.slice(4*i,4*i+4),'M'+(i+1)].map(id=>({id,title:stageTitle(id),done:data.cleared.includes(id),lit:data.fireflies.includes(id),current:id===data.stage,action:available(id)?()=>chooseTrail(id,cancel):null})))
}
function complete(s){
 if(exitScene(s))return
 if(s.z===guardian&&!s.stag||wardens[s.z]&&!s.trial)return launch(0,0,true,true)
 campaignEnd(s)
}

const storyBook=Object.fromEntries(Object.entries(routes).map(([id,c]:[string,any])=>[id,[c.index,c.region,c.tier,c.checkpoints]]))
function stageRoute(z,arena){
 const id=idFor(z),region=storyBook[id][1]
 const theme=regions[region],plan=campaignPlan(z)
 const moon=z===guardian&&(!campaign||data.duel||!!level?.drill)
 let c:any
 if(arena||moon)c=arena?prologue():moonArena()
 else{
  const path=plan.steps.map(([x,w,y,kind,time],i)=>({i,x,w,y,kind,time,
   gap:i?x-plan.steps[i-1][0]-plan.steps[i-1][1]:0,tag:['lamp','bat','end'].includes(kind)?kind:undefined}))
  const safety=(plan.safety||[]).map(([x,w,y,recover])=>({x,w,y,recover,extra:true}))
  c={path,ledges:[...path,...safety],width:path.slice(-1)[0].x+path.slice(-1)[0].w}
 }
 c.stageID=id
 c.plan=arena||moon?{}:plan
 c.moon=moon
 if(campaign){c.tier=storyBook[id][2];c.wind=c.plan.wind||[]}
 c.theme={...theme,music:region%2}
 return Object.assign(c,{region,hue:0xffffff,bg:['bg_autumn_panorama','bg_rain_panorama','bg_frost_panorama','bg_moon_panorama'][region],rooms:[],orbs:[],hints:[],name:woodTitle(z)})
}
// Campaign IDs, stage sources, biome, movement tier and named lanterns are explicit.
// Geometry uses the same coordinates as the original one-way collision layer.
const campaignKeys=Object.keys(storyBook),mainKeys=campaignKeys.slice(0,12)
const sidePaths={M1:['C1-03','C1-04',1],M2:['C2-02','C2-03',2],M3:['C3-02','C3-03',4]}
const idFor=z=>campaignKeys.find(id=>storyBook[id][0]===z)
function campaignPlan(z){return routes[idFor(z)]}
function campaignFlag(s){return !!s.c.tier}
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
 d.feather=d.cleared.includes('C1-03')||!!d.wingEarned
 d.armorSeen=[4,8].filter(k=>Array.isArray(d.armorSeen)&&d.armorSeen.includes(k))
 const times={}
 for(const id of Object.keys(encounters))for(let i=0;i<drillNames.length;i++){
  const key=id+'-'+i,value=d.practiceBest?.[key]
  if(Number.isSafeInteger(value)&&value>0&&value<60*60*24*60)times[key]=value
 }
 d.practiceBest=times
 d.defeats=fauna.map((_,k)=>{
  const n=d.defeats?.[k]
  return Number.isSafeInteger(n)&&n>=0?Math.min(n,999999):0
 })
 d.ranksSeen=fauna.map((_,k)=>Object.keys(rankTips).filter(r=>
  (r==='knight'&&d.armorSeen.includes(k))||(Array.isArray(d.ranksSeen?.[k])&&d.ranksSeen[k].includes(r))))
 d.seen=fauna.map((_,i)=>i).filter(i=>Array.isArray(d.seen)&&d.seen.includes(i))
 if(!d.melodies||typeof d.melodies!=='object'||Array.isArray(d.melodies))d.melodies={}
 if(!d.explored||typeof d.explored!=='object'||Array.isArray(d.explored))d.explored={}
 const p=campaignPlan(z).explore
 if(!d.duel&&p&&d.stage==='C1-03'&&d.checkpoint>=p.end&&!d.explored[d.stage]){
  d.explored[d.stage]={seen:[0,p.lift[0]],open:true}
 }
 if(d.visit&&(!p||d.visit.id!==d.stage||d.checkpoint!==p.start||!Array.isArray(d.visit.keys)))d.visit=null
 d.revision=revision
}
function available(id){
 const before=sidePaths[id]?.[0]||mainKeys[mainKeys.indexOf(id)-1]
 return id==='C1-01'||!!before&&data.cleared.includes(before)
}
function enterStory(id,cp=0,duel=false){
 if(!available(id))return
 if(!cp)finishVisit()
 data.stage=id;data.zone=storyBook[id][0]
 if(!cp){data.lantern=null;data.pendingPass=null;data.passStep=0;data.visit=null}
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
 const desc=next?copyOf(stageNotes[id].clear_copy)+(chapterEnd?'\n'+copyOf('CHAPTER.'+id.slice(0,2)+'.CLEAR'):''):copyOf(d.lastEnding+'.BODY')+'\n'+copyOf(d.lastEnding+'.CODA')
 dialog(next?stageTitle(id):copyOf(d.lastEnding+'.TITLE'),desc,[
  ...(next?[[tr(chapterEnd?'进入下一章　':'前往　',chapterEnd?'Next chapter · ':'To ')+stageTitle(next),()=>enterStory(next)]]:[]),
  ...(side?[[tr('探寻　','Seek ')+stageTitle(side),()=>enterStory(side)]]:[]),
  [tr('战役地图','Campaign'),map],[tr('返回主界面','Main Menu'),toHome]],bookTitle(),toHome)
 menu.kind='arrival'
 if(next){
  menu.destination=woodTitle(storyBook[next][0])
  menu.heading=tr(chapterEnd?'下一章':'下一关',chapterEnd?'NEXT CHAPTER':'NEXT STAGE')+'　·　'+next.slice(1)
 }
}

function campaignHints(s){
 if(s.trial||s.stag)return
 const x=s.b.center.x
 const cue=s.c.plan.cues?.filter(a=>x>=a[0]).slice(-1)[0]
 if(!cue||s.lastCue===cue)return
 s.lastCue=cue
 s.tip(cue[en?2:1]+(s.z===4?touch?tr(' · 双箭头',' · Arrows'):' · Shift':''),3600)
}
function rewindCampaign(s){
 s.lastCue=null
 s.loops=(s.c.plan.loops||[]).map(([i,j,k])=>({hub:s.c.path[i],stamps:[s.c.path[j],s.c.path[k]],next:0,open:s.cp>i}))
 s.rituals=s.c.path.filter(l=>['lesson','parry','snow','hail'].includes(l.kind)).map(l=>({
  l,done:l.i<s.cp,clock:0,score:0,round:0,bolt:null
 }))
}
function trainingField(s){
 const x=s.b.center.x
 return s.rituals?.find(r=>!r.done&&['lesson','parry'].includes(r.l.kind)&&x>=r.l.x-55&&x<r.l.x+r.l.w+20)
}
// The lamp is both entrance and exit. Visit the high seals in order, then
// physically land back at the lamp. Later named checkpoints imply this is open.
function returnCircuits(s,t){
 const b=s.b,g=s.ink
 for(const loop of s.loops){
  const {hub,stamps}=loop,x=hub.x+hub.w-14
  if(loop.open||Math.abs(x-b.center.x)>1600)continue
  if(loop.next<2&&onLedge(s,stamps[loop.next])){
   loop.next++;bell();burst(s,b.center.x,b.center.y,16,0x89ffed)
  }
  if(onLedge(s,hub)&&loop.next===2){
   loop.open=true;bell();burst(s,x,hub.y-66,21,0x79ebfb)
   const missed=s.melody?.notes.find(n=>!n.lit&&n.kind==='perch'&&stamps.includes(n.l))
   if(missed)s.tip(tr('高台音符未亮 · 回到音符台轻按 ','Note still dark · Return to the perch and tap ')+pulseKey(),4200)
   else s.tip(tr('回环已合 · 向右出发','Circuit complete · Head right'))
   continue
  }
  if(b.center.x>x-15&&b.center.x<x+96){
   const vy=b.velocity.y;b.reset(x-16,b.center.y);b.setVelocity(0,vy)
   if(s.dashing>0){s.dashing=0;b.setAllowGravity(true)}
  }
  if(Math.abs(b.center.x-hub.x)<820){
   sealArt(s,x,loop.next+'/2')
   if(loop.next===2)advise(s,tr('向右走下高台，落回原来的金灯','Walk off the right edge. Land at the first lamp.'))
   else if(onLedge(s,hub))advise(s,tr('从左沿长按跳跃，向左上方收集两枚星印','Hold jump at the left edge. Find both seals.'))
  }
  for(let i=0;i<2;i++){
   const a=stamps[i],cx=a.x+a.w/2,cy=a.y-38+(data.reduced?0:4*Math.sin(t*3+i))
   const hue=loop.next>i?0x71ffed:i===loop.next?0xffda72:0x8895b7
   g.fillStyle(0x082035,.91).fillCircle(cx,cy,20).lineStyle(2,hue).strokeCircle(cx,cy,19)
   g.fillStyle(hue).fillTriangle(cx-10,cy,cx,cy-14,cx+10,cy).fillTriangle(cx-10,cy,cx,cy+14,cx+10,cy)
  }
 }
}
// The opening is one connected hollow. Its canopy ends at the vine,
// revealing the panoramic forest beyond it. Static ink is built once.
function makeGrove(s){
 const plan=s.c.plan.grove
 if(!plan)return
 const branch=s.c.path[plan.vine],spring=s.c.path[plan.spring]
 const x=branch.x+branch.w*.55,y=branch.y-35
 const g=s.add.graphics().setDepth(1)
 g.fillStyle(0x110f23,.86).fillRect(-1800,-850,x+1800,2500)
 for(let i=0;i<10;i++){
  const a=i*394-320,mid=350+95*Math.sin(i*1.83)
  if(a+180>x)break
  g.fillStyle(0x773e33,.38).fillEllipse(a,mid,357,1850)
  g.fillStyle(0x28182a,.92).fillEllipse(a-7,mid,317,1720)
  for(let j=0;j<4;j++)g.lineStyle(4,0xbd6541,.21).strokeEllipse(a-10,mid,246-j*45,1260-j*151)
  g.fillStyle(0x115059,.54).fillEllipse(a,mid,157,304)
  g.lineStyle(6,0xe59857,.42).strokeEllipse(a,mid,157,304)
  g.fillStyle(0xf3b765,.92).fillEllipse(a,mid,24,51)
  glow(s,a,mid,197,0xff922d,.62).setDepth(1)
 }
 const thief=s.add.image(0,0,'bat').setDepth(7).setDisplaySize(82,54)
 const ember=s.add.image(0,0,'gem').setDepth(7).setDisplaySize(21,27)
 s.grove={x,y,spring,thief,ember,start:s.c.path[plan.thief].x,cut:false,lifted:false}
}
function cutVine(s,blade){
 const v=s.grove
 if(!v||v.cut||!insideBlade(s,v.x,v.y,blade))return false
 v.cut=true
 impact(s,v.x,v.y);burst(s,v.x,v.y,14,0xffce77)
 fx(750,133,.22,.06,0,'triangle')
 return true
}
function groveDevices(s,t){
 const v=s.grove,b=s.b,g=s.ink
 const {x,y,spring:l}=v
 const tx=Math.max(v.start,b.center.x+282)
 v.thief.visible=v.ember.visible=!v.cut&&tx<x-52&&tx-b.center.x<820
 if(v.thief.visible){
  const h=183+(data.reduced?0:17*Math.sin(t*5))
  v.thief.setPosition(tx,h);v.ember.setPosition(tx,h+31)
 }
 if(!v.cut){
  if(x-b.center.x<296){
   const hint=tr('靠近金结，轻按','Approach the knot and tap ')+pulseKey()+tr('割断藤蔓',' to cut the vine')
   advise(s,hint)
   g.lineStyle(3,0xfff3bf,.9).strokeCircle(x,y,data.reduced?33:34+4*Math.sin(t*5))
  }
  for(let k=0;k<19;k++){
   const a=y-30*k
   g.lineStyle(13,0x3c251d,1).lineBetween(x,a+20,x,a-20)
   g.lineStyle(5,0xd69b4c,1).lineBetween(x-7,a+12,x+7,a-12)
   g.fillStyle(k%2?0x73bf84:0xe08b48,1).fillEllipse(x+(k%2?19:-19),a-8,28,10)
  }
  g.lineStyle(5,0xffcd67,1).strokeCircle(x,y,23).fillStyle(0xfff2be,1).fillCircle(x,y,12)
 }
 const cx=l.x+l.w/2
 // A bright strip marks safe takeoff even with motion effects disabled.
 const edge=l.x+l.w
 g.fillStyle(0xffda76,.8).fillRoundedRect(edge-100,l.y-5,94,9,4)
 for(const dx of [66,45,24])g.lineStyle(3,0xffefac).lineBetween(edge-dx-7,l.y-15,edge-dx,l.y-23).lineBetween(edge-dx,l.y-23,edge-dx+7,l.y-15)
 g.fillStyle(0xffdeb1,1).fillRoundedRect(cx-28,l.y,56,86,14)
 g.fillStyle(0xae3735,1).fillEllipse(cx,l.y+25,l.w,53)
 g.lineStyle(4,0xffcc87,1).lineBetween(l.x,l.y,l.x+l.w,l.y)
 for(let i=-3;i<=3;i++)g.fillStyle(0xffe3af,1).fillEllipse(cx+i*43,l.y+19,20,9)
}
function campaignDevices(s,dt,t){
 followFirefly(s,t);endingLights(s);returnCircuits(s,t)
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
  if(p.gold&&!p.back&&d<199&&s.parry>0){p.back=true;s.parry=0;impact(s,p.x,p.y,true);bell()}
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

function aimBlade(s){
 const x=s.axis*(Number(!!held.right)-Number(!!held.left)||stickAxis)
 const y=Number(!!held.south)-Number(!!held.north)||stickY
 if(Math.hypot(x,y)>.15)s.aim=Math.round(Math.atan2(y,x)/(Math.PI/4))*Math.PI/4
}
function chargeDrag(s){
 if(s.control>0&&s.affliction===2)return .58
 if(s.recovery>0)return .79
 if(!s.casting)return 1
 const f=Math.min(1,s.charge/.48)
 return 1-.66*f*f*(3-2*f)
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
 dialog(author,copyOf(l.copy_id),[
  [end?tr('继续','Continue'):tr('下一句','Next'),end?done:()=>readScene(c,done,n+1)],
  [tr('跳过','Skip'),done]],(l.time_layer==='past'?tr('旧时回声 · ','Faint Echo · '):'')+stageTitle(c.stage_id)+'   '+(n+1)+' / '+c.lines.length,done)
 menu.kind='story'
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
 if(!items.length)return dialog(tr('来路','Remembrance'),story.opening.map(copyOf).join('\n'),[[tr('返回','Return'),cancel]],profileTitle(),cancel)
 const id=items[n],q=stageNotes[id],c=story.scenes.find(item=>item.stage_id===id&&data.scenes.includes(story.revision+'/'+item.id))
 const turn=delta=>storyLog(cancel,(n+delta+items.length)%items.length)
 dialog(stageTitle(id),[q.enter_copy,q.inspect_copy||q.body_copy,q.clear_copy].map(copyOf).join('\n'),[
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
const glades=[2,5,9], guardian=13
function moonArena(){
 const path=[{i:0,x:0,y:547,gap:0,w:1790,k:1},{i:1,x:1855,y:490,gap:65,w:340,k:2,tag:'end'}]
 return {width:2195,path,ledges:[...path],wind:[],hints:[],bridges:[],plates:[],cracks:[],orbs:[]}
}

// Tethers and traps use world coordinates. A lock checks the full crossing, even during a dash.
function makeMechanisms(s){
 const path=s.c.path
 s.rings=[];s.gates=[];s.fragile=[];s.ink=s.add.graphics().setDepth(8);s.thread=s.add.graphics().setDepth(11)
 const ring=(i,dx,y,required=true)=>{
  const x=path[i].x+path[i].w+dx
  const a={x,y,required,i,lit:false,halo:glow(s,x,y,128,0xffb449).setDepth(7)}
  s.rings.push(a)
  if(required)s.gates.push({x:x+153,a})
 }
 if(s.trial){initTrail(s);if(s.z===2)ring(1,-600,159,false);return}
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
 for(const a of s.rings)a.lit=a.i<s.cp
 for(const g of s.gates)if(!g.a)g.left=0
 for(const f of s.fragile){
  f.phase='solid';f.clock=0;f.l.enabled=true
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
 if(!s.attached&&s.rings.some(r=>Math.abs(x-r.x)<600)){
  const g=s.thread.lineStyle(2,0xa3fff6,.27)
  for(let i=-18;i<18;i+=2){
   const u=i*.047,v=u+.055
   g.lineBetween(x+482*Math.sin(u),y-482*Math.cos(u),x+482*Math.sin(v),y-482*Math.cos(v))
  }
  for(const r of s.rings)if(readyRing(r)&&Math.abs(x-r.x)<365&&y>r.y+14&&Math.hypot(y-r.y,x-r.x)<482)
   g.lineStyle(2,0xaeffef,.56).strokeCircle(r.x,r.y,38)
 }
 if(!s.attached&&held.hook&&s.latchReady&&s.dashing<=0){
  const list=s.rings.filter(a=>(!preview||readyRing(a))&&!(a===s.lastRing&&a.lit&&dir>=0&&x>a.x&&s.rings.some(n=>n.i===a.i&&n.x>x&&!n.lit))&&Math.abs(x-a.x)<365&&y>a.y+14&&Math.hypot(y-a.y,x-a.x)<482&&(a!==s.lastRing||s.rehook<=0))
  list.sort((a,b)=>Math.abs(a.x-x)+(a.lit?300:0)-Math.abs(b.x-x)-(b.lit?300:0))
  const a=list[0]
  if(a){
   s.attached=a;s.holdLeft=2.6;s.latchReady=false;s.coyote=0;s.buffer=0;s.fly=0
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
 if((s.holdLeft-=dt)<=0){stopTether(s);s.latchReady=false;return false}
 if(s.holdLeft<.8)s.thread.lineStyle(4,0xffac78,.85).strokeCircle(a.x,a.y,25+s.holdLeft*22)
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
  melodyStep(s,t)

  if(campaign&&!s.arena)for(const w of s.winds)if(!w.ridden&&s.b.center.x>w.left-385&&s.b.center.x<w.right+90)sealArt(s,w.right-15,tr('按住跳跃','Hold jump'))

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
  if(Math.abs(g.x-x)>1250||g.a&&g.a.i<s.cp)continue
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
   for(let i=0;i<8;i++){
    const theta=i*Math.PI/4-Math.PI/2
    ink.fillStyle(i/8<fraction?color:0x244058,.91).fillCircle(g.x+17*Math.cos(theta),100+17*Math.sin(theta),3.4)
   }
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
  if(f.phase==='solid'&&b.support===l){
   f.phase='cracking';f.clock=f.limit;fx(230,98,.35,.055,0,'triangle')
   s.tip(tr('裂台将坠　·　立即起跳','The ledge is breaking. Jump!'),1100)
  }
  if(f.phase==='cracking'){
   f.clock-=dt;l.land.x=m+(data.reduced?0:Math.sin(t*70)*(1-f.clock/f.limit)*4)
   if(f.clock<.46)l.land.setTint(0xff8480)
   if(f.clock<=0){
    l.enabled=false;s.fracture(l.land,data.reduced);burst(s,m,l.y,12,0xff987d);fx(151,54,.19,.045)
    f.phase='gone';f.clock=2.6
   }
  }else if(f.phase==='gone'&&(f.clock-=dt)<=0){
   f.phase='solid';l.enabled=true;l.land.setVisible(true).setX(m).setTint(l.tint)
  }
  if(Math.abs(m-x)>1100)continue
  if(f.phase!=='gone')drawFracture(ink,l,f.phase==='cracking'?clamp(1-f.clock/f.limit,0,1):0)
  else{
   const half=l.w*.5*clamp(1-f.clock/.45,0,1)
   ink.lineStyle(2,0x99f2ed,.7).lineBetween(m-half,l.y,m+half,l.y)
  }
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
 const dx=o.state==='return'?o.x-o.sx:o.state==='aim'||o.state==='strike'?o.tx-o.sx:x-p.x
 o.face=facing(dx,o.face);p.setFlipX(o.face<0)
 p.setDisplaySize(o.state==='strike'?119:105,o.state==='aim'?54:67+10*Math.sin(t*18))
 o.aura.setPosition(p.x,p.y).setAlpha(o.state==='aim'?.91:.39);p.angle=o.state==='tired'?27:Math.sin(t*5)*6
 return o.state!=='tired'&&o.state!=='return'
}
// Chapter I state is independent of the three legacy chapter slots.
const woodTitle=z=>routes[idFor(z)].name[en?1:0]
const memoryCount=()=>count(data.memories)
const pulseKey=()=>touch?tr('扇刃键','Blade'): 'F'
// A seal is keyed by the encounter, never inferred from the furthest lamp.
// The last lamp doubles as a round trip to a missed challenge.
function setupMelody(s){
 const plan=s.c.plan.notes
 if(!plan)return
 const gate=s.c.path[plan.gate],id=s.c.stageID
 const known=data.melodies[id]
 // The third field is the permanent save key, independent of platform order.
 const notes=plan.keys.map(([kind,i,key=kind+'-'+i],j)=>{
  const l=s.c.path[i]
  const x=kind==='swing'?s.rings.find(a=>a.i===i).x:l.x+l.w/2
  const y=kind==='swing'?230:l.y-(kind==='guard'?124:69)
  const color=[0xffcc75,0x89fbd3,0xe6aaff,0x91deff][j]
  const aura=glow(s,x,y,127,color,.56).setDepth(7)
  return {l,kind,i,x,y,key,color,aura,lit:Array.isArray(known)&&known.includes(key)}
 })
 s.melody={notes,gate,x:gate.x+gate.w-40,open:notes.every(n=>n.lit)}
 if(s.c.plan.explore?.bellTower){
  const portal=s.objects.find(o=>o.tag==='end')
  s.basin={portal,water:s.add.graphics().setDepth(3),height:0}
  drawBasin(s,true)
 }
}
function drawBasin(s,snap=false){
 const {water,portal}=s.basin,q=s.melody
 const count=q.notes.filter(n=>n.lit).length
 const target=portal.y-255+count*99
 const y=s.basin.height=snap||data.reduced?target:Math.min(target,s.basin.height+4)
 portal.img.visible=portal.aura.visible=q.open
 const x=q.x+12
 water.clear().fillStyle(0x124f73,.87).fillRect(x,y,1100,800-y)
 water.lineStyle(4,0x86efea,.87).lineBetween(x,y,x+1100,y)
 for(const [i,n] of q.notes.entries()){
  const h=portal.y-255+i*99
  water.fillStyle(0x0c2338).fillCircle(x+48,h,17).lineStyle(3,n.color).strokeCircle(x+48,h,16)
  if(n.lit)water.fillStyle(0x79ffdb).fillCircle(x+48,h,10)
 }
}
function noteName(k){
 return k==='guard'?tr('击败守音兽','Defeat the marked foe'):
  k==='swing'?tr('牵丝荡过星环','Swing through the ring'):
  k==='wind'?tr('按住跳跃乘风','Ride the wind'):
  tr('站在高台轻按 ','On the perch, tap ')+pulseKey()
}
function atNote(s,n){
 return n.kind==='perch'&&!n.lit&&s.b.support===n.l
}
function noteInput(s){
 const q=s.melody
 return !!q&&!q.open&&(q.notes.some(n=>atNote(s,n))||s.b.center.x>q.x-246)
}
function melodyStep(s,t){
 const q=s.melody
 if(!q)return
 const b=s.b,g=s.ink,x=b.center.x
 let near=''
 for(const [j,n] of q.notes.entries()){
  const active=n.kind==='guard'?s.pack.some(m=>m.i===n.i&&m.gone):
   n.kind==='swing'?s.rings.some(a=>a.i===n.i&&a.lit&&a===s.attached):
   n.kind==='wind'?s.winds.some(w=>w.right===n.l.x-74&&w.ridden):
   atNote(s,n)&&pressed.pulse
  if(!n.lit&&active){
   n.lit=true
   data.melodies[s.c.stageID]=q.notes.filter(k=>k.lit).map(k=>k.key)
   save();burst(s,n.x,n.y,20,n.color);fx(880,880)
   q.open=q.notes.every(k=>k.lit)
   if(q.open){s.hasWing=true;bell()}
   s.tip(q.open?tr('和弦已成 · 音墙解除，获得星翎','Chord complete · Gate open · Wings earned'):tr('音符点亮','Note awakened'),1900)
   if(s.hunt===n){s.returnToSeal=true;return}
  }
  if(Math.abs(x-n.x)>980)continue
  const y=n.y+(data.reduced?0:Math.sin(t*3+j)*4),u=n.x,c=n.lit?0x6fffea:n.color
  n.aura.setAlpha(n.lit?.18:.68)
  g.fillStyle(0x071835,.92).fillCircle(u,y,25).lineStyle(2,c).strokeCircle(u,y,24)
  g.fillStyle(c).fillEllipse(u-5,y+8,15,10).lineStyle(3,c).lineBetween(u+2,y+7,u+2,y-13).lineBetween(u+2,y-13,u+12,y-8)
  if(n.lit)g.lineStyle(3,c).lineBetween(u+12,y+17,u+17,y+22).lineBetween(u+17,y+22,u+26,y+11)
  if(!n.lit&&Math.abs(x-u)<430)near=noteName(n.kind)
 }
 if(s.basin&&x>q.x-1200)drawBasin(s)
 const missing=q.notes.find(k=>!k.lit)
 if(x>q.x-1050){
  if(missing){
   sealArt(s,q.x,tr('音符未齐','Missing notes'))
   if(x>q.x-246){
    near=pulseKey()+tr(' 追寻缺音 · ',' Locate · ')+noteName(missing.kind)
    if(pressed.pulse&&!s.attached){
     const checkpoint=s.c.path.filter(l=>l.i<missing.i&&l.tag==='lamp').pop()
     s.hunt=missing;s.cp=checkpoint?.i||0;s.resetAtLamp()
     s.tip(noteName(missing.kind)+tr(' · 完成后自动回门',' · Return after activation'),3800)
     return
    }
   }
  }else{
   g.lineStyle(3,0x81f5dd,.78).strokeEllipse(q.x,q.gate.y-70,58,140)
   for(let i=0;i<8;i++)g.fillStyle(0xffdb8b).fillCircle(q.x+15*Math.sin(i+t),q.gate.y-(i*21+t*33)%155,3)
  }
 }
 if(near)hud.clue=near
}
// Clamp after physics AND tether movement, before any portal or save trigger.
function blockSeal(s){
 const q=s.melody,b=s.b
 if(!q||q.open||b.center.x<=q.x-28)return
 b.center.x=q.x-28;b.velocity.x=Math.min(0,b.velocity.x)
 s.dashing=0;s.attached=null;b.setAllowGravity(true)
}

function resetWood(s){
 s.pulse=0;s.rest=0;s.haloInk?.clear()


}
function setupWood(s){
 const c=s.c
 s.haloInk=s.add.graphics().setDepth(12)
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
  if(!s.arena&&!w.ridden&&x>w.left-385&&x<w.right+90){
   ward(s,w.right-15,0x68efff)
   clue=tr('按住跳跃　·　乘风穿过青幕','Hold jump to lift the veil')
  }
 }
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
 if(s.stag)clue=s.stag.life?s.stag.cue:tr("前往月门","Enter the moon gate")
 if(hud.clue!==clue)hud.clue=clue
}

function woodHelp(z){
 if(z===3||z===7||z===10)return regions[regionOf(z,0)].title[en?1:0]+tr('　·　留意地面制动距离','  ·  Watch your stopping distance.')
 if(z===guardian)return tr('守月之鹿　·　靠近的金光用回响反弹，跳过红刺','Moon Keeper   ·   Echo near gold. Leap over red.')
 if(z===1)return tr('牵丝荡环、击败守钟兽、在紫色钟台轻按扇刃','Swing, defeat the guard and tap Blade on the violet perch.')
 if(z===2)return tr('裂台变红前起跳，蓄力斩可击落刺蝠','Jump before the ledge breaks. Charge a strike against bats.')
 if(z===5||z===15)return tr('风井里按住跳跃，借风向上','Hold jump in the blue current to rise.')
 return woodTitle(z)+'　·　'+pulseKey()+tr(' 释放回响',' for Echo')
}

// Four action drawings per guardian: approach, warning, strike and recovery.
function makeStag(s){
 const mask=s.add.image(857,298,'guardians').setDepth(7)
 mask.pose=12;mask.width=318;mask.height=348
 const aura=glow(s,857,298,565,0x77f9ff,.7).setDepth(4)
 s.stag={mask,aura,shots:[]}
}
function perform(s,a,row,pose,face){
 const p=row===3?a.mask:a.img,g=row===3?s.haloInk:s.mark
 const id=row*4+pose,changed=p.pose!==id
 if(changed){
  a.poseAge=0
  if(pose===1)fx(262,425,.10,.022)
  if(pose===2){
   fx(row===0?750:355,105,.16,.036)
   if(!data.reduced)burst(s,p.x,p.y,9,[0xf687bd,0x71efff,0xbcdaff,0xffbc67][row],98)
  }
 }
 a.poseAge=(a.poseAge||0)+1/60
 p.pose=id;p.setTexture('guardians')
 if(pose<=1||a.facing==null)a.facing=face
 p.setFlipX(row!==3&&a.facing>0)
 const k=data.reduced?0:Math.max(0,1-a.poseAge/.22)
 const beat=k*Math.sin(k*Math.PI)
 const width=[[188,172,228,141],[192,180,243,189],[207,164,238,190],[298,287,348,286]][row][pose]
 const ratio=[[.74,.93,.63,.70],[.79,1,.604,.686],[.84,.867,.71,.732],[1.11,1.03,.83,.97]][row][pose]
 const w=width*(1+beat*(pose===2?.11:-.045))
 p.setDisplaySize(w,w*ratio)
 // Keep the crab's feet on the arena floor while its claw changes height.
 if(row===1){
  p.oy=a.phase==='fight'&&p.y>380?1-(473-p.y)/p.displayHeight:.5
  p.angle*=.44
 }
 if(row===3)p.oy=.51
 if(row===0&&pose===3&&a.mode==='rest')p.oy=1-(473-p.y)/p.displayHeight
 else if(row===0)p.oy=.5
 if(data.reduced)p.angle=0
 // Sparks converge before the hit. Short, directional speed lines follow release.
 const c=[0xff8ba7,0x6bfff6,0xc6edff,0xffdd8b][row]
 if(pose===1&&!data.reduced){
  const r=67+(1-(a.poseAge*1.8)%1)*50
  for(let i=0;i<7;i++){
   const theta=i*6.283/7+a.poseAge,dx=Math.cos(theta),dy=Math.sin(theta)
   g.lineStyle(2,c,.74).lineBetween(p.x+dx*r,p.y+dy*r,p.x+dx*(r+13),p.y+dy*(r+13))
  }
 }
 if(pose===2&&k>0&&!data.reduced)for(let i=-2;i<=2;i++){
  const dir=row===3?-1:a.facing,x=p.x-dir*75,y=p.y+i*14
  g.lineStyle(3,c,k).lineBetween(x,y,x-dir*(71-8*Math.abs(i))*k,y-i*4)
 }
}
function bestiary(selected=data.seen[0]??0,back=toHome){
 const visible=data.seen.includes(selected)
 const turn=dir=>()=>bestiary((selected+dir+fauna.length)%fauna.length,back)
 dialog(tr('林野图鉴','Field Guide'),visible?fauna[selected][en?3:2]:tr('还未相遇，走近它就能记录。','Come closer to a creature to record it.'),
  [[tr('上一页','Previous'),turn(-1)],[tr('返回','Back'),back],[tr('下一页','Next'),turn(1)]],
  tr('已相遇  ','Encountered  ')+data.seen.length+' / '+fauna.length,back)
 if(visible){
  const ranks=data.ranksSeen[selected].map(r=>rankTips[r][en?1:0])
  menu.details=[tr('击败 ','Defeated ')+data.defeats[selected],...ranks].join('  ·  ')
 }
 menu.selected=selected
 menu.fieldGuide=fauna.map((f,i)=>({armored:data.armorSeen.includes(i),name:data.seen.includes(i)?f[en?1:0]:'?',action:()=>bestiary(i,back)}))
}
function populate(s){
 s.pack=[];s.creatures=s.add.graphics().setDepth(9)
 if(s.trial||s.stag)return
 const list=s.c.plan.enemies||[]
 // Each entry is [platform, species, speed, optional rank, optional partner species].
 for(const [i,main,speed,rank='normal',partner] of list){
  const l=s.c.path[i],paired=partner!=null
  const spawn=(kind,role,offset)=>{
   const stats=ranked(s.c.tier,speed,role)
   const f=fauna[kind],x=l.x+l.w*offset,y=l.y-f[4]*stats.size
   const img=s.add.image(x,y,stats.knight?'knights':'fauna').setDepth(8).setDisplaySize(f[5],f[6])
   s.pack.push({i,l,kind,x,y,px:x,py:y,...stats,img,aura:glow(s,x,y,132,f[7],.42).setDepth(6)})
  }
  spawn(main,rank,paired?.72:.63)
  if(paired)spawn(partner,'normal',.28)
 }
 resetPack(s)
}
function recruit(s,kind,px,floor){
 const f=fauna[kind],x=clamp(px,120,1630),y=floor-f[4]
 const img=s.add.image(x,y,'fauna').setDepth(8).setDisplaySize(f[5],f[6])
 const m={i:s.pack.length,kind,x,y,px:x,py:y,img,l:{x:x-174,w:348,y:floor},
  ...ranked(s.c.tier,.82),summoned:true,aura:glow(s,x,y,132,f[7],.42).setDepth(6)}
 resetEnemy(m);s.pack.push(m)
}
function resetPack(s){
 for(const m of s.pack)resetEnemy(m)
}
function defeat(s,m){
 scatter(s,m.img,s.b.center.x,m.kind,data.reduced)
 m.gone=true;m.img.visible=m.aura.visible=false;m.bolts=[]
 recordDefeat(s,m)
 if(m.rank==='lord'){
  drop(s,m.px,m.py,0,true)
  labelPop(s,m.px,m.py-50,tr('号令解除','Rally broken'),'#fff68c')
 }else if(m.knight){
  drop(s,m.px,m.py,Math.random()<.55?0:3,true)
  labelPop(s,m.px,m.py-50,tr('破甲','Armor broken'),'#fff68c')
 }else drop(s,m.px,m.py,m.summoned?0:m.kind===1||m.kind===9?3:0)
}
function hitEnemy(s,m,power){
 if(m.gone)return
 if(power===5&&braced(m)&&(s.b.center.x-m.px)*m.face>=0){
  m.guardFlash=.18
  fx(1070,384,.13,.04)
  labelPop(s,m.px,m.py-56,tr('格挡 · 绕背','Blocked · Flank'),'#adf4ff')
  burst(s,m.px+m.face*50,m.py,9,0x78dcff)
  return
 }
 if(m.phase==='rest'&&m.timer>.18){
  const bonus=power===5?4:power===15||power===29?6:0
  power+=bonus
  if(bonus)labelPop(s,m.px,m.py-63,tr('破绽','Opening'),'#ffe584')
 }
 m.hp=Math.max(0,m.hp-power)
 if(!m.hp){defeat(s,m);return}
 stagger(m,s.b.center.x)
 labelPop(s,m.px,m.py-40,'−'+power,'#fffabb')
 burst(s,m.px,m.py,11,m.knight?0xbbefff:0xffc17a)
 fx(523,212)
}
function observe(s,k,rank='normal',persist=true){
 if(s.drill)return
 const first=!data.seen.includes(k),roles=data.ranksSeen[k]
 if(!first&&roles.includes(rank))return
 if(first){
  data.seen.push(k)
  s.discovery=tr('图鉴新增  ·  ','Recorded  ·  ')+fauna[k][en?1:0];s.found=2.5
 }
 if(!roles.includes(rank))roles.push(rank)
 if(rank==='knight'&&!data.armorSeen.includes(k))data.armorSeen.push(k)
 if(persist)save()
}
function recordDefeat(s,m){
 if(s.drill)return
 observe(s,m.kind,m.rank,false)
 data.defeats[m.kind]=Math.min(999999,data.defeats[m.kind]+1)
 save()
}
function creatures(s,t,dt){
 const b=s.b,x=b.center.x,y=b.center.y,g=s.creatures
 g.clear()
 coordinate(s.pack,b.center)
 for(const m of s.pack){
  if(m.gone)continue
  if(Math.abs(x-m.x)>1450){
   if(m.phase!=='watch'){const hp=m.hp;resetEnemy(m);m.hp=hp}
   continue
  }
  const k=m.kind,d=Math.hypot(m.px-x,m.py-y)
  if(d<390&&m.px>s.cam.scrollX&&m.px<s.cam.scrollX+1280){
   const first=!data.seen.includes(k)
   observe(s,k,m.rank)
   if(m.badge&&!m.warned){
    m.warned=true
    s.tip(rankTips[m.rank][en?3:2],2300)
   }else if(first&&!k&&!s.z)s.tip(pulseKey()+tr(' 轻按两斩，或蓄至金色一击击倒',' · Tap twice up close or hold until gold.'),2700)
  }
  const damage=()=>{if(!(s.dashing>0||s.attached))hurt(s,m.power)}
  const contact=stepEnemy(m,b,g,t,dt,damage,s.cover?shot=>{
   const shield=s.cover.find(q=>Math.abs(shot.x-q.x)<28&&shot.y>=q.y-q.height&&shot.y<=q.y)
   if(!shield)return false
   burst(s,shot.x,shot.y,4,0x8cdcf7)
   return true
  }:undefined)
  const distance=Math.hypot(m.px-x,m.py-y)
  if(!m.touchLock&&distance<46*m.size&&(s.dashing>0||b.velocity.y>50&&y<m.py-12)){
   m.touchLock=.38
   if(m.knight){
    if(s.dashing<=0)b.setVelocityY(-545)
    burst(s,m.px,m.py-26,11,0xc9faff);fx(523,212)
   }else{
    if(s.dashing<=0&&held.jump)b.setVelocityY(-538)
    hitEnemy(s,m,12);burst(s,m.px,m.py,17,0xffce85);fx(700,132,.24);s.extra=true;s.canDash=true
   }
   continue
  }
  if(m.knight&&Math.abs(y-m.py)<49&&Math.abs(x-m.px)<55&&s.dashing<=0&&m.phase!=='hurt'){
   const side=Math.sign(x-m.px)||m.face
   b.center.x=m.px+55*side
   if(contact)damage()
  }
  if(contact&&distance<44)damage()
 }
}

// Material, brake acceleration (px/s²), visible top inside the atlas cell.
const surfaces:[string,string,number,number][]=[
 ['绒苔','Moss',1780,.49],['秋木','Bark',1220,.47],['霜晶','Ice',470,.45],
 ['紫辉','Amethyst',790,.39],['枫叶','Maple',1050,.385],['青铜','Bronze',920,.38],
 ['水岩','Slate',620,.34],['伞菌','Mycelium',1490,.39],['熔壳','Cinder',2070,.4],
 ['刺根','Root',2310,.36],['云羽','Feather',1320,.34],['琥珀','Amber',2760,.33]
]
function prologue(){
 const path=[[0,330,531],[445,1510,473],[2070,372,296,'end']].map(([x,w,y,tag],i)=>({x,w,y,i,tag,k:i,gap:i?115:0}))
 return {path,ledges:[...path],orbs:[],width:2442,bg:'forest',hints:[],name:tr('萤灯试炼','First Flight')}
}
function floorType(s){
 if(s.bird?.life&&s.z===9&&[610,853,1096].some(x=>s.b.center.x>=x&&s.b.center.x<x+88))return 0
 return s.b.support?.material??-1
}
function setupFight(s){
 s.maxHP=100+(s.stag?memoryCount()*20:0)
 s.mark=s.add.graphics().setDepth(11)
 s.label=s.add.text(0,0,'',{font:'bold 15px "Microsoft YaHei",sans-serif',padding:{x:9,y:4},backgroundColor:'#061d31dc',color:'#ffe7ae'}).setOrigin(.5,1).setDepth(17)
 s.gifts=[];s.bird=null
 if(s.trial){
  s.bird={img:s.add.image(1200,240,'guardians').setDepth(8).setDisplaySize(251,157),aura:glow(s,1200,240,305,0xff6666,.78).setDepth(6)}
 }
 hud.intro=''
}
function setupArena(s){
 if(!s.bird&&!s.stag)return
 const row=encounters[s.c.stageID].row
 if(row===1||row===3)for(const x of row===1?[568,1215]:[119,563,1240,1510])
  s.winds.push({left:x-61,right:x+61,high:242,active:false})
 s.arena=createEncounter(s,{data,roar:row=>host.roar?.(row),recruit,labelPop,hurt,impact,burst,tune,perform,tr,fx,observe:k=>observe(s,k),
  name:s.stag?tr('守月之鹿','Moon Keeper'):wardens[s.z][en?1:0],
  finish:(p,row)=>{
   if(!s.drill&&!row&&!data.feather){
    data.feather=data.wingEarned=true;save();bell()
    labelPop(s,s.b.center.x,s.b.center.y-40,tr('轻羽觉醒 · 二段跳','Double jump unlocked'),'#ffeda5')
   }
   p.visible=(s.bird||s.stag).aura.visible=false
   tune(s.c.theme.music);hud.clue=''
   s.cam.flash(440,252,225,160);bell()
   if(s.drill){s.b.stop();s.immune=3;return}
   s.tip(tr('守卫已退 · 前往月门','The moon gate is open'),4100)
  }
 })
}
function resetFight(s){
 for(const m of s.pack)if(m.summoned){m.img.destroy();m.aura.destroy()}
 s.pack=s.pack.filter(m=>!m.summoned)
 for(const item of s.gifts){item.icon.destroy();item.aura.destroy()}
 s.gifts=[];s.dropIndex=0;s.pickup=null;s.label.visible=true;s.hero.clearTint().setAlpha(1)
 Object.assign(s,{hp:s.maxHP,found:0,counter:0,impact:0,parry:0,immune:0,charge:0,casting:false,flashTime:0,jumpCD:0,rest:0,hasWing:false,
  boosted:0,slick:0,flying:0,helpTimer:0,helpCount:0,chargeReady:false,blade:null})
 s.arena?.reset()
 hud.intro=''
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
 if(s.drill)s.drill.hits++
 if(s.assisted)amount=Math.ceil(amount*.64)
 s.hp=Math.max(0,s.hp-amount);s.immune=1.3
 s.stun=.14;s.weak=2.6;s.casting=false;s.buffer=0;s.dashing=0
 if(s.attached)stopTether(s)
 s.b.setAllowGravity(true);s.b.sustain(false)
 tag(s,tr('受伤','HURT')+' −'+amount,'#ff9889')
 s.cam.shake(135,.005);fx(231,72,.23,.065)
 burst(s,s.b.center.x,s.b.center.y,11,0xff8056)
 if(!s.hp)s.revive()
}
const boons:[string,string,string,number][]=[
 ['露心','Dew','✚',0xff766a],['风铃','Gale','»',0x7bffb5],
 ['流璃','Slip','≈',0x79cdff],['星翎','Wings','✦',0xfed378]
]
function drop(s,x,y,forced=-1,full=false){
 // Respect specified battle gifts. Cycle enemy drops so the player can anticipate each effect.
 const type=forced>=0?forced:[0,3,0,1,0,2][s.dropIndex++%6]
 if(type<0)return
 let l=s.c.ledges.filter(l=>l.enabled&&x>=l.x-55&&x<=l.x+l.w+55).sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y))[0]
 if(!l)l=s.c.path.reduce((a,b)=>Math.abs(x-a.x-a.w/2)<Math.abs(x-b.x-b.w/2)?a:b)
 x=clamp(x,l.x+24,l.x+l.w-24)
 const end=l.y-35,def=boons[type],aura=glow(s,x,end,95,def[3],.86).setDepth(8)
 const icon=s.add.text(x,end,def[2],{font:'bold 30px Georgia',color:'#'+def[3].toString(16),stroke:'#06182c',strokeThickness:5}).setOrigin(.5).setDepth(9)
 s.gifts.push({x,end,icon,aura,type,full,age:0,ttl:forced<0?8:6})
}
function gifts(s,dt){
 if(s.pickup&&(s.pickup.life-=dt)<=0)s.pickup=null
 if(pressed.wing&&s.hasWing&&!s.attached&&!s.flying){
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
   const before=s.hp
   if(type===0)s.hp=it.full?s.maxHP:Math.min(s.maxHP,s.hp+35)
   if(it.full&&type===0){s.weak=s.stun=s.control=s.cool=s.jumpCD=s.rest=0;s.extra=s.canDash=true}
   s.pickup={type,life:2,healed:s.hp-before}
   if(type===1)s.boosted=6
   if(type===2)s.slick=4
   if(type===3)s.hasWing=true
   const note=[tr('露心 +','Dew +')+s.pickup.healed,tr('风铃 · 加速 6 秒','Gale · 6s'),tr('流璃 · 零摩擦 4 秒','Slip · 4s'),tr('星翎 · Q 或羽键飞行一次','Wings · Press Q or the wing once')][type]
   burst(s,x,y,17,boons[type][3],97);s.light.setTint(boons[type][3])
   s.tip(note,2300);labelPop(s,x,y-33,boons[type][en?1:0],'#fff1a6');bell()
  }
  if(take||left<=0){icon.destroy();aura.destroy();s.gifts.splice(s.gifts.indexOf(it),1)}
 }
 const battle=s.arena&&(s.bird||s.stag).phase==='fight'
 if(battle&&(s.helpTimer+=dt)>=(s.stag?9:s.z===9?10:s.z===6?11:13)){
  s.helpTimer=0;s.helpCount++
  const center=s.bird?930:343,offset=s.b.center.x<center?155:-155
  const choice=s.hp<=s.maxHP*.65||s.helpCount%2?0:s.stag||s.z===9?3:1
  drop(s,center+offset,480,choice)
  s.tip(tr('援助落地　·　6 秒内拾取','A gift has fallen. Pick it up in 6s.'),1800)
 }
}
function insideBlade(s,x,y,a=s.blade){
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

function impact(s,x,y,reflect=false){
 s.impact=.24;s.contact={x,y,reflect}
 if(reflect){
  s.counter=.32
  s.cam.shake(96,.004)
  burst(s,x,y,19,0xfff6bb,145)
  fx(740,1560,.15,.05)
 }else fx(165,66,.09,.064)
}
function contactArt(s){
 if(!(s.impact>0))return
 const {x,y,reflect}=s.contact,g=s.mark,k=s.impact/.24,r=18+(data.reduced?0:53*(1-k))
 g.lineStyle(5*k,reflect?0x8cffff:0xffb452,k).strokeCircle(x,y,r)
 if(data.reduced)return
 for(let i=0;i<10;i++){
  const u=i*Math.PI/5+.17,v=r+8+(i%2?32:10)*k
  g.lineStyle(4*k,0xfff7ce,k).lineBetween(x+r*.6*Math.cos(u),y+r*.6*Math.sin(u),x+v*Math.cos(u),y+v*Math.sin(u))
 }
}
// A tap can intercept incoming field shots even when no creature is in
// melee range. The counter goes back to the shooter and cannot hit twice.
function deflect(s,blade){
 let any=false
 for(const m of s.pack){
  if(m.gone)continue
  const shot=m.bolts.find(p=>insideBlade(s,p.x,p.y,blade)&&
   (p.x-blade.x)*p.vx+(p.y-blade.y)*p.vy<0)
  if(!shot)continue
  any=true
  impact(s,shot.x,shot.y,true)
  const g=s.mark
  g.lineStyle(6,0x9fffee,.9).lineBetween(shot.x,shot.y,m.px,m.py)
  for(let i=0;i<6;i++){
   const u=i/6
   const trail=mote(s,shot.x+(m.px-shot.x)*u,shot.y+(m.py-shot.y)*u,20,0x83fff8).setDepth(12)
   s.tweens.add({targets:trail,x:m.px,y:m.py,alpha:0,duration:130,onComplete:()=>trail.destroy()})
  }
  hitEnemy(s,m,10)
 }
 return any
}
function combat(s,t,dt){
 tickBody(s,dt)
 s.mark.clear()
 for(const k of ['parry','rest','immune','flashTime','flying','boosted','slick','pulse','found','counter','impact'])s[k]=Math.max(0,s[k]-dt)
 const b=s.b,x=b.center.x,y=b.center.y
 if(s.pulse<=0)s.blade=null
 if(s.arena){
  s.arena.step(dt)
  if(s.bird)hud.clue=s.bird.life?s.bird.cue:''
 }
 if(s.dying||s.stun>0)return
 gifts(s,dt)
 const nearBell=noteInput(s)
 const nearEmber=s.z&&s.c.orbs.some(i=>{const l=s.c.path[i];return !l.open&&Math.hypot(x-l.core.x,y-l.core.y)<201})
 s.useDevice=!!pressed.pulse&&(nearBell||nearEmber||(preview&&litTarget(s)))
 if(pressed.pulse&&(s.stag?.life||campaign&&trainingField(s))&&!s.attached){
  if(s.stag&&!s.rest)for(const m of s.pack)if(m.summoned&&!m.gone&&Math.hypot(m.px-x,m.py-y)<177){
   hitEnemy(s,m,15);s.rest=s.bladeDelay=.46;impact(s,m.px,m.py)
  }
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
   const quick={x,y:y-10,face:s.face,yaw:s.aim,radius:126}
   if(s.charge>=.32){
    s.pulse=.21;if(!preview)s.rest=2.4;s.landed=false
    s.blade={x,y:y-10,face:s.face,yaw:campaign?s.aim:undefined,radius:204}
    fx(750,133,.22,.06,0,'triangle')
    const hit=(px,py)=>{
     s.landed=true;impact(s,px,py);burst(s,px,py,24,0xffcb64,167);labelPop(s,px,py-30,tr('命中','HIT'),'#ffe392')
    }
    if(cutVine(s,s.blade))s.landed=true
    guardHit(s,hit)
    for(const o of s.objects)if(o.tag==='bat'&&!o.gone&&insideBlade(s,o.img.x,o.img.y)){
     hit(o.img.x,o.img.y);scatter(s,o.img,x,-1,data.reduced);drop(s,o.x,o.y);o.gone=true;o.aura.destroy();o.img.destroy()
    }
    for(const m of s.pack){
     if(m.gone)continue
     m.bolts=m.bolts.filter(p=>{if(!insideBlade(s,p.x,p.y))return true;hit(p.x,p.y);return false})
     if(insideBlade(s,m.px,m.py)){hit(m.px,m.py);hitEnemy(s,m,m.knight&&(x-m.px)*m.face<0?29:15)}
    }
    const a=s.bird
    const blocked=a?.life&&a.phase==='fight'&&a.mode!=='rest'&&insideBlade(s,a.img.x,a.img.y)
    if(a)s.arena.strike(hit,(x,y)=>insideBlade(s,x,y))
    if(preview){s.recovery=.32;s.rest=s.bladeDelay=s.landed?1.48:.86;logPreview(s,'attack_resolved',{result:s.landed?'hit':'miss',recovery:s.rest,target:s.bird?'boss':'field'})}
    if(s.landed){s.cam.shake(80,.003);fx(523,1160,.17);tag(s,tr('命中！','HIT!'),'#ffde77')}
    else{tag(s,blocked?tr('护盾抵挡','BLOCKED'):tr('落空 · MISS','MISS'),'#bcbeea');fx(262,110,.26,.03)}
   }else if(cutVine(s,quick)){
    s.blade=quick;s.pulse=.21;s.rest=s.bladeDelay=.36;s.recovery=.18;s.landed=true
    tag(s,tr('断藤','Vine cut'),'#ffdf92')
   }else if(deflect(s,quick)){
    s.blade=quick;s.pulse=.21;s.rest=s.bladeDelay=.36;s.recovery=.18;s.landed=true
    tag(s,tr('回击','Return'),'#affff8')
   }else if(s.pack.some(m=>!m.gone&&insideBlade(s,m.px,m.py,quick))){
    s.blade=quick
    s.pulse=.21;s.rest=s.bladeDelay=.46;s.recovery=.24;s.landed=true
    for(const m of s.pack)if(!m.gone&&insideBlade(s,m.px,m.py)){
     impact(s,m.px,m.py);burst(s,m.px,m.py,12,fauna[m.kind][7])
     hitEnemy(s,m,5)
    }
    s.cam.shake(58,.002);tag(s,tr('快斩','Quick cut'),'#ffdf92')
   }else{tag(s,tr('蓄力不足','Too early'),'#ffa47d');if(preview)logPreview(s,'attack_resolved',{result:'short',recovery:0})}
  }
 }
 bladeArt(s,t)
}
function battleHUD(s){
 const b=s.b,mat=floorType(s),tagName=(s.flying?tr('飞行','Flight'):s.attached?tr('牵丝','Tether'):s.slick?tr('流璃','Slip'):s.boosted?tr('疾风','Gale'):s.hp<=30?tr('濒危','Critical'):tr('灯蛾','Moth'))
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
const wardens={2:['烬羽巡猎者','Ashwing'],6:['潮汐铠王','Tidebreaker'],9:['镜霜织母','Frostweaver']}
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
function onLedge(s,l){return s.b.support===l&&l.enabled&&s.b.center.x>=l.x-10&&s.b.center.x<=l.x+l.w+10}
function syncSteps(r){
 for(const [j,l] of r.steps.entries()){
  const open=j<=r.stage
  l.enabled=open;l.land.setAlpha(open?1:.34)
 }
}
function stairRoom(s,r,t){
 const g=s.ink,steps=r.steps,b=s.b
 if(!r.done&&onLedge(s,steps[r.stage])){
  r.stage++;syncSteps(r);fx(410+67*r.stage,500+67*r.stage,.16,.04)
  if(r.stage===steps.length-1){
   r.done=true;bell();burst(s,b.center.x,b.bottom-25,25,0xffd184)
   if(r.first&&!data.feather){
    s.tip(tr('长按跳得更高 · 击败烬羽后解锁二段跳','Hold jump for height. Defeat Ashwing for a second jump.'),4100)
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
   scatter(s,r.sentry,s.b.center.x,-1,data.reduced);r.dead=true;r.sentry.visible=false;hit(x,y)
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
  const look=clamp((u-531)/180,-1,1)
  r.sentry.setPosition(X+531+look*6,Y-57+3*Math.sin(t*5)).setAngle(look*13+4*Math.sin(t*3))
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
  case 0:return data.feather?tr('轻羽已醒 · 在空中再跳一次','Jump again in the air.'):tr('跟着金色萤光向右跳','Follow the golden lights to the right.')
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
 for(const m of s.shifts){m.age=0;m.hit=false;m.off=undefined;m.l.enabled=true;m.l.land.hinge=0;m.l.land.setTint(m.l.tint).setScale(m.l.land.scaleX,m.scale).setAlpha(1)}
 for(const w of s.wicks){
  for(const o of w.guards){o.img.destroy();o.aura.destroy()}
  s.objects=s.objects.filter(o=>o.wick!==w)
  w.guards=[];w.spawn=0;w.pending=0;w.wave=0;w.lit=w.clear=w.i<s.cp
  for(const a of w.rings)a.lit=w.clear
 }
 if(s.trial||s.stag)tune(s.trialWon?s.c.theme.music:s.stag?2:s.c.theme.music)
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
 if(flip&&u>=1.23){m.hit=false;m.age=0}
 l.enabled=!off
 const g=s.ink,col=off?0x9acfee:remaining<.27?0xff6667:flip?0xffc269:0x70eeff
 const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}
 if(flip){
  // Copper axle at the collision surface. Edge-on at release, full turn on return.
  const lift=smooth((u+.24)/.48),ret=smooth((u-.88)/.35)
  const angle=data.reduced?(off?180:0):180*(lift+ret)
  l.land.hinge=angle
  l.land.setTint(off?0x8597bb:remaining<.27?0xffb085:l.tint).setAlpha(off?.24+.56*ret:1)
  if(m.off!==off){
   if(m.off!==undefined&&!data.reduced){burst(s,x,y,9,col,80);fx(off?355:512,off?91:790,.12)}
   m.off=off
  }
  if(Math.abs(s.b.center.x-x)>1100)return
  const theta=angle*Math.PI/180,d=15*Math.sin(theta),edge=5*Math.cos(theta)
  const left=l.x+11,right=l.x+l.w-11
  const points=[{x:left,y:y-d},{x:right,y:y-d},{x:right+edge,y:y+d},{x:left-edge,y:y+d}]
  if(Math.abs(d)>.2)g.fillStyle(0x673727,.92).fillPoints(points,true)
  g.lineStyle(2,col,off?.54:.96).lineBetween(left,y-d,right,y-d)
  for(const a of [left,right]){
   const rotation=theta*(a===left?1:-1)
   for(let j=0;j<8;j++){
    const v=rotation+j*Math.PI/4,dx=Math.cos(v),dy=Math.sin(v)
    g.lineStyle(6,0x40202a).lineBetween(a+dx*9,y+dy*9,a+dx*17,y+dy*17)
    g.lineStyle(3,col).lineBetween(a+dx*10,y+dy*10,a+dx*16,y+dy*16)
   }
   g.fillStyle(0x432630).fillCircle(a,y,12).lineStyle(2,col).strokeCircle(a,y,11)
   const spin=theta+Math.PI*(off?1:1-remaining)
   g.lineBetween(a-7*Math.cos(spin),y-7*Math.sin(spin),a+7*Math.cos(spin),y+7*Math.sin(spin))
   g.fillStyle(0xffefae).fillCircle(a,y,2.5)
  }
  // The axle stays on the contact line. Reversing the teeth on the far
  // side makes the underside readable even while the sprite is edge-on.
  const rail=y+Math.cos(theta)*18
  g.lineStyle(5,0x4d2c29,.95).lineBetween(left+12,rail,right-12,rail)
  g.lineStyle(2,col,.86).lineBetween(left+12,rail-1,right-12,rail-1)
  for(const side of [-1,1]){
   const pivot=x+side*(l.w*.5-22),end=x+side*(28+32*(1-remaining))
   g.lineStyle(4,0x88533a).lineBetween(pivot,y,end,rail)
   g.fillStyle(col).fillCircle(end,rail,4)
  }
  for(let i=-1;i<=1;i++){
   const px=x+26*i,py=y-13-Math.abs(d)
   if(!off&&remaining>.27&&i!==0)continue
   g.fillStyle(col,.95).fillTriangle(px-6,py-6,px+6,py-6,px,py+2)
  }
 }else{
  const reveal=off?smooth((u-.92)/.31):smooth(-u/.36)
  l.land.setAlpha(off?.09+.55*reveal:.38+.62*reveal)
  if(Math.abs(s.b.center.x-x)>1100)return
  for(let i=-2;i<=2;i++){
   const px=x+i*l.w*.16,py=y-8-(data.reduced?0:Math.sin(i+m.age*6)*4+20*(1-reveal))
   g.fillStyle(col,.35+.6*reveal).fillTriangle(px-6,py,px+6,py,px,py+10)
  }
 }
}
// Progress keeps its cue until landing, so turning in the air never flips it.
function showRoute(s,t){
 const routes=s.c.plan.guides
 if(!routes)return
 const ground=s.b.support
 if(ground){
  const cue=routes.find(([i])=>ground.i===i)
  if(cue&&cue!==s.routeCue){
   if(!s.seenCues)s.seenCues=new Set()
   if(!s.seenCues.has(cue)){s.tip(cue[en?3:2],2100);s.seenCues.add(cue)}
  }
  s.routeCue=cue
 }
 if(!s.routeCue)return
 const [source,destination]=s.routeCue
 if(!s.z&&data.feather&&source>=2&&source<=4)return
 const from=s.c.path[source],to=s.c.path[destination]
 if(!to.enabled)return
 const dir=to.x>from.x?1:-1
 const a=dir>0?from.x+from.w-36:from.x+36
 const b=dir>0?to.x+50:to.x+to.w-50
 const g=s.ink
 for(let i=1;i<=6;i++){
  const u=i/7,x=a+(b-a)*u,y=from.y+(to.y-from.y)*u-28-Math.sin(Math.PI*u)*60
  const k=data.reduced?.72:.65+.32*Math.sin(t*4-i*.9)
  g.fillStyle(0xffaf37,.22*k).fillCircle(x,y,9)
  g.fillStyle(0xffeb98,k).fillCircle(x,y,3)
 }
 const y=to.y-28
 g.lineStyle(2.5,0xffefb0,.94).lineBetween(b-dir*8,y-7,b,y).lineBetween(b,y,b-dir*8,y+7)
}
function previewDevices(s,dt,t){
 showRoute(s,t)
 if(campaign)campaignDevices(s,dt,t)
 for(const m of s.shifts)shiftTile(s,m,dt)
 for(const w of s.wicks)hangingLight(s,w,dt,t)
 if(s.plume){
  const {img,aura}=s.plume
  img.visible=aura.visible=false
 }
 if(s.c.stageID==='C3-04'&&!s.stag&&!s.warned&&s.b.support===s.c.path[s.c.path.length-2]){
  s.warned=true;s.hp=s.maxHP
  s.tip(tr('月殿前的灯 · 生命已恢复','Sanctuary lamp · Health restored'))
  burst(s,s.b.center.x,s.b.bottom-40,14,0x89ffed)
 }
 if(s.z===2&&!s.trial&&s.b.center.x>s.finish-740&&!s.warned){
  s.warned=true;s.hp=s.maxHP;s.tip(tr('前方是烬羽的巢穴 · 生命已恢复','Ashwing awaits. Health restored.'))
 }
}
// Static silhouettes share the terrain camera. Only the eclipse shade moves.
function buildCourt(s){
 const city=s.c.stageID==='C3-03'
 if(!city&&(s.c.stageID!=='C3-04'||s.c.moon))return
 const g=s.add.graphics().setDepth(1)
 const pillar=(x,y,w)=>{
  g.fillStyle(0x171b38,.92).fillRect(x-w/2,y,w,790-y)
  g.fillStyle(0x43405f,.83).fillRect(x-w/2,y,w*.17,790-y)
  g.fillStyle(0x494464).fillRect(x-w*.68,y,w*1.36,26)
  g.lineStyle(3,0xd6ac79,.72).lineBetween(x-w*.68,y+24,x+w*.68,y+24)
 }
 if(city){
  // Ruined street, open square, then a vaulted gallery.
  const plaza=s.c.path[11].x,hall=s.c.path[s.c.plan.explore.start].x
  for(let i=0;i<13;i++){
   const x=167+i*506,y=190+(i*83)%200
   g.fillStyle(0x171a36,.85).fillRect(x,y,351,800-y).fillTriangle(x-25,y,x+118,y-93,x+364,y)
   for(let j=0;j<3;j++)g.fillStyle(0xe4b06d,.5).fillRoundedRect(x+42+j*106,y+32,28,66,14)
  }
  for(const [x,y] of [[plaza,201],[plaza+286,346],[hall-746,306],[hall-348,160]])pillar(x,y,126)
  // Broken columns intercept projectiles but leave a walkable lane behind.
  s.cover=[12,17].map(i=>{
   const l=s.c.path[i]
   return {x:l.x+93,y:l.y,height:90}
  })
  s.shelter=s.add.graphics().setDepth(5)
  for(let x=hall;x<s.c.width;x+=780){
   pillar(x,130,94)
   g.lineStyle(24,0x353555,.82).lineBetween(x,216,x+390,42).lineBetween(x+390,42,x+780,216)
  }
  s.eclipse=s.add.graphics().setScrollFactor(0).setDepth(2)
 }else{
  const court=s.c.path[s.c.plan.explore.start].x
  for(const [x,y] of [[375,212],[1030,395],[court-492,104],[court+496,111],[s.finish-782,222],[s.finish-218,192]])pillar(x,y,108)
  for(const x of [court,s.finish-492]){
   g.lineStyle(14,0xb09986,.68).strokeCircle(x,304,241)
   g.lineStyle(3,0xffd99d,.89).strokeCircle(x,304,217)
   for(const dir of [-1,1]){
    g.lineStyle(12,0xab8c78).lineBetween(x,375,x+dir*122,256).lineBetween(x+dir*122,256,x+dir*139,160)
    g.lineStyle(7,0xdabc92).lineBetween(x+dir*118,260,x+dir*65,198)
   }
  }
 }
}
function scenery(s,dt,t){
 previewRoom(s)
 const cam=s.cam,w=cam.width,h=cam.height,range=Math.max(0,s.c.width-w)
 const reduced=data.reduced
 const x=s.b.center.x
 if(s.eclipse){
  const phase=clamp(x/s.c.width,0,1)
  const dark=Math.sin(Math.PI*phase)
  s.shelter.clear()
  for(const q of s.cover){
   q.height=94+dark*69
   const h=q.y-q.height
   s.shelter.fillStyle(0x282d4e,.96).fillRect(q.x-23,h,46,q.height)
    .fillStyle(0x636783).fillTriangle(q.x-23,h,q.x+23,h,q.x-13,h-22)
    .lineStyle(4,0x91efd8).lineBetween(q.x-23,h,q.x-23,q.y)
    .lineStyle(2,0x8ca6c3).lineBetween(q.x-15,h+34,q.x+6,h+13).lineBetween(q.x+6,h+13,q.x+3,h)
  }
  s.eclipse.clear().fillStyle(0x0c1032,.42*dark).fillRect(0,0,1280,720)
   .fillStyle(0xffdfb0,.82).fillCircle(938,207,86)
   .fillStyle(0x181936,.98).fillCircle(938+178*(2*phase-1),207,84)
 }
 const turn=s.loops.find(q=>!q.open&&x>=q.hub.x-90&&x<q.hub.x+q.hub.w)
 const focus=turn&&turn.next===0?turn.hub.x-20:campaign&&s.c.plan.turn&&x>s.c.plan.turn[0]&&x<s.c.plan.turn[1]?s.c.plan.turn[2]:!s.z&&!data.feather&&x>1180&&x<2120?1590:x+(reduced?0:120*s.face)
 const boss=s.bird||s.stag
 const duel=boss?.life&&boss.phase!=='sleep'
 const aim=duel?clamp((boss.img||boss.mask).x-x,-700,700):0
 const target=clamp((duel?x+aim*.36+(reduced?0:clamp(s.b.velocity.x*.16,-66,66)):focus)-w/2,0,range)
 cam.scrollX=clamp(cam.scrollX+(target-cam.scrollX)*(1-Math.exp(-6.5*dt)),s.sectionLeft,s.sectionRight-w)
 const tex=s.bg,scale=Math.max(w/tex.width,(h+16)/tex.height)
 tex.setScale(scale)
 const slack=Math.max(0,tex.displayWidth-w),pan=reduced?0:Math.min(slack,range*.45)
 tex.setPosition(-(slack-pan)/2-(range?clamp(cam.scrollX/range,0,1):0)*pan,(h-tex.displayHeight)/2+(reduced?0:Math.sin(t*.19)*6))
}
function folio(page,backToMap){
 const [key,z,hint,english]=[
  ['ashwing',2,'躲开俯冲。焚羽夹击时留在两道火线之间，收翼后蓄力斩。','Dodge the dive. Stay between flames. Strike as the wings fold.'],
  ['tidebreaker',6,'潜潮看蓝线，贴地就跳，高处就落。把锚引到浪头前。','Jump a low tide, drop below a high one. Use the anchor as cover.'],
  ['frostweaver',9,'避开实线后蓄力切断金结。冰柱能挡冰梭。','Dodge solid silk and cut the knot. Shelter behind pillars.'],
  ['moonkeeper',13,'月蚀时跳过暗纹，落地后轻点弹回金光。','Vault the eclipse and tap to parry gold as you land.']
 ][page]
 const name=z===13?woodTitle(z):wardens[z][en?1:0]
 const next=()=>folio((page+1)%4,backToMap)
 dialog(name,tr(hint,english),
  [[tr('上一页','Previous'),()=>folio((page+3)%4,backToMap)],[tr('下一页','Next'),next],[tr('返回选关','Return'),backToMap]],
  tr('守卫图鉴','Guardians')+'   ✦   '+(page+1)+' / 4',backToMap)
 const id=idFor(z)
 if(data.cleared.includes(id))menu.buttons.splice(2,0,[tr('守卫练习','Practice'),()=>practiceMenu(id,()=>folio(page,backToMap))])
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
  Object.assign(this,{z,trial,trialWon:false,stag:null,idx:i,c:stageRoute(z,trial),cp,fromSave:cp>0,elapsed:0,falls:0,objects:[],winds:[],seen:new Set(),cool:0,dying:0,leaving:0,face:1,wasGround:false,trail:0,lastCount:-1})
  const c=this.c
  this.bg=this.add.image(0,0,c.bg).setOrigin(0).setDisplaySize(1710,962).setScrollFactor(0)
  this.add.rectangle(640,360,1280,720,0x031932,[.24,.31,.24][i]).setScrollFactor(0)
  makeGrove(this)
  buildCourt(this)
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
  makeMechanisms(this);populate(this);setupMelody(this);setupFight(this);setupArena(this);this.firefly=null;this.finale=this.sunrise=false;if(campaign&&!this.drill)placeFirefly(this);this.resetAtLamp()
  ui('play')
hud.clue='';this.tip(hintFor(this));scenery(this,0,0)
  this.renderHero(0)
 }
 ledge(l){
  const {x,y,w,k,tag}=l,mid=x+w/2
  const id=l.material=this.c.plates?.includes(l.i)?5:this.c.theme.mat
  // A single native sliced sprite follows the entire one-way surface.
  const land=this.add.image(mid,y,'ledge'+id).setOrigin(.5,surfaces[id][3]).setDepth(4)
  land.width=w*(id===4?1.043:1.063)
  land.height=l.extra?clamp(w*.27,64,95):clamp(w*.46,86,176)
  l.land=land;l.enabled=true;l.tint=l.extra?0x95c6c1:0xffffff
  if(l.extra)land.setAlpha(.84).setTint(l.tint)
  if(!l.kind||l.kind==='lamp'||l.kind==='end'||l.kind==='feather'){
   if(this.c.moon&&!tag)return
   const rim=this.add.graphics().setDepth(5)
   const col=l.extra?0x8efde6:0xffe5a0
   rim.lineStyle(l.extra?2:1.5,col,l.extra?.85:.46).lineBetween(x+8,y,x+w-8,y)
   for(const sign of [-1,1]){
    const edge=mid+sign*(w/2-9)
    rim.fillStyle(col,.86).fillCircle(edge,y,2.2)
   }
  }
  if(l.extra&&l.recover!=null){
   const goal=this.c.path[l.recover]
   const right=goal.x+goal.w/2>mid
   const start=right?x+w-55:x+55,end=right?goal.x+32:goal.x+goal.w-32
   for(let i=1;i<=4;i++){
    const u=i/5
    mote(this,start+(end-start)*u,y+(goal.y-y)*u-20-39*Math.sin(Math.PI*u),13+i*3,0x94ffe3).setDepth(7)
   }
  }
  if(!tag)return
  let o:any={l,x:mid,y,tag}
  if(tag==='lamp'){
   o.img=this.add.image(mid,y+3,'lamp').setOrigin(.5,1).setDisplaySize(98,128)
   if(l.i===this.c.plan.explore?.start||this.c.plan.course?.turns.some(t=>!t.practiceOnly&&t.lamp===l.i))o.door=woodDoor(this,mid,y,this.c.region)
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
 oriented(msg){
  if(!msg||this.axis===1)return msg
  return msg.replace(/左|右|\bleft\b|\bright\b/gi,k=>({左:'右',右:'左',left:'right',right:'left'})[k.toLowerCase()])
 }
 tip(msg,life=3300){this.hint=this.oriented(msg);this.hintTime=life}
 enterArea(resume=false){
  const id=this.c.stageID,p=this.c.plan.explore
  const record=data.explored[id]??={seen:[],open:false}
  const run=resume?data.visit:{id,at:0,keys:[],dew:false}
  data.visit=run
  const inside=run.inside&&p.cell
  const stats=inside?(record.inner??={seen:[]}):record
  const trip=inside?run.inside:run
  this.area=new Explore(inside?p.cell:p,this,{record:stats,run:trip,tr,data,save,bell,observe,recordDefeat,fx,note:noteName,button:pulseKey()})
  this.area.land(this.area.tiles[trip.at])
  this.casting=false;this.attached=null;this.cam.fadeIn(190)
  clearKeys();save()
 }
 openDoor(door,done){
  clearKeys()
  if(data.reduced){done();return}
  this.openingDoor={door,done,frame:0}
  fx(305,154,.23,.031)
 }
 doorStep(){
  const flow=this.openingDoor
  const u=++flow.frame/18
  flow.door.leaf.swingY=84*u*(2-u)
  if(flow.frame<18)return
  this.openingDoor=null
  clearKeys()
  flow.done()
 }
 areaStep(){
  const a=this.area,dir=Number(!!held.right)-Number(!!held.left)||stickAxis
  const action=a.step(dir,held,pressed)
  this.cam.fade=Math.max(0,this.cam.fade-.09)
  pressed={}
  if(!action)return
  if(a.doorReady&&action.leave)this.openDoor(a.door,()=>this.finishArea(a,action))
  else this.finishArea(a,action)
 }
 finishArea(a,action){
  this.area=null;clearKeys()
  if(action.cell){
   data.visit.inside={at:0,keys:[]}
   this.enterArea(true);return
  }
  if(a.plan.cellRoom){
   if(action.reward){
    a.ctx.record.found=true
    this.hp=Math.min(this.maxHP,this.hp+35)
   }
   delete data.visit.inside
   this.enterArea(true)
   if(action.reward)this.area.say(tr('秘境已记录 · 露心恢复','Secret logged · Dew restored'))
   return
  }
  if(action.hunt){
   const n=action.hunt
   this.hunt=n
   this.cp=this.c.path.filter(l=>l.i<n.i&&l.tag==='lamp').pop()?.i||0
   this.resetAtLamp();this.tip(noteName(n.kind),3900)
  }else{
   if(data.returnSave){
    finishVisit()
    if(data.active===0)start()
    else{level=null;tune(0);campaignMap(toHome)}
    return
   }
   const hp=this.hp,wing=this.hasWing
   data.visit=null
   const drained=a.plan.bellTower&&this.melody.open
   this.cp=data.checkpoint=drained?this.melody.gate.i:a.plan.end
   markLantern(this);save()
   this.resetAtLamp();this.hp=hp
   this.hasWing=wing||!!this.melody?.open
   this.tip(drained?tr('水已退 · 前往月门','Low tide · Take the moon gate'):tr('回到主路 · 向右继续','Back on trail · Head right'))
  }
  this.renderHero(this.elapsed*.001);this.cam.fadeIn(210);bell()
 }
 // The HUD consumes screen directions. Mirror the world-space target only once.
 noteGuide(){
  const n=this.hunt
  if(!n)return null
  const b=this.b,floor=b.support
  const label=tr('寻找音符 ','Find note ')+(this.melody.notes.indexOf(n)+1)+' / '+this.melody.notes.length
  if(this.doorReady)return {label,dir:0,hint:this.doorLabel}
  const perch=n.kind==='perch'
  const at=atNote(this,n)
  const dx=n.x-b.center.x
  const dir=at||Math.abs(dx)<32?0:Math.sign(dx)*this.axis
  let hint=noteName(n.kind)
  if(perch&&!at){
   if(floor===this.c.path[this.cp]&&this.c.plan.explore?.bellTower)
    hint=this.oriented(tr('向右上方跳两次，到紫色钟台轻按扇刃','Jump up and right twice. Tap Blade on the violet perch.'))
   else if(floor===this.c.path[this.cp]&&this.loops.some(l=>l.hub===floor&&l.stamps.includes(n.l)))
    hint=this.oriented(tr('从金灯台左沿向左上跳两次，站上音符台','Jump twice up-left from the lamp’s left edge'))
   else if(floor?.i>n.i)
    hint=tr('错过音符 · 返回高台或从前方木门重试','Missed the note · Return to the perch or retry at the door')
   else hint=tr('跳上音符台，轻按 ','Land on the note and tap ')+pulseKey()
  }
  return {label,dir,hint}
 }
 setSection(){
  const course=this.c.plan.course,all=course?.turns||[]
  const turns=all.filter(t=>!t.practiceOnly)
  const section=turns.filter(t=>t.lamp<=this.cp).length
  this.section=section
  this.axis=(course?.start||1)*(section%2?-1:1)
  this.nextTurn=turns[section]
  const prev=turns[section-1]
  const resume=data.pendingPass&&data.pendingPass===data.lantern&&all.find(t=>t.lamp===this.cp)
  const end=this.nextTurn&&this.c.path[this.nextTurn.lamp]
  const p=this.c.plan.explore
  const pending=p&&this.cp<p.start&&!this.hunt
  this.nextArea=pending?p:null
  this.doorReady=false
  for(const o of this.objects)if(o.door){
   const active=o.l.i===this.nextArea?.start||o.l.i===this.nextTurn?.lamp
   o.door.show(active)
   o.img.visible=o.aura.visible=!active
  }
  this.sectionLeft=prev?this.c.path[prev.lamp].x:0
  this.sectionRight=end?end.x+end.w:this.c.width
  if(p&&this.cp>=p.end&&!this.hunt)this.sectionLeft=Math.max(this.sectionLeft,this.c.path[p.end].x)
  if(pending){
   const edge=this.c.path[p.start]
   this.sectionRight=Math.min(this.sectionRight,edge.x+edge.w)
  }
  this.cam.scrollX=clamp(this.b.center.x-415,this.sectionLeft,this.sectionRight-1280)
  if(!this.hunt&&p&&data.visit?.id===this.c.stageID&&this.cp===p.start)this.enterArea(true)
  else if(resume&&!this.hunt)this.enterPass(resume)
 }
 enterPass(turn){
  const id=[4,6,2,3][this.c.region]
  this.passage=new Passage(turn,this.c.bg,id,surfaces[id][3],this.c.region)
  const step=data.passStep
  if(Number.isInteger(step)&&step>0&&step<turn.path.length)this.passage.index=step
  this.passage.reset(this.b)
  this.cam.fadeIn(230)
  this.casting=false
  clearKeys()
 }
 travel(){
  const p=this.passage
  const dir=Number(!!held.right)-Number(!!held.left)||stickAxis
  const index=p.index
  const done=p.step(this.b,dir,pressed.jump,data.feather,data.reduced,()=>fx(620+p.index*48,920+p.index*48,.19),held.jump,this,pressed.pulse,held.hook)
  this.cam.fade=Math.max(0,this.cam.fade-1/14)
  pressed={}
  if(!done){
   if(p.index!==index){data.passStep=p.index;save()}
   return
  }
  this.openDoor(p.door,()=>this.finishPass())
 }
 finishPass(){
  this.passage=null
  if(data.returnSave&&!data.visit){
   finishVisit()
   if(data.active===0)start()
   else{level=null;tune(0);campaignMap(toHome)}
   return
  }
  data.pendingPass=null;data.passStep=0;save()
  const l=this.c.path[this.cp]
  this.b.reset(l.x+l.w/2,l.y-24)
  this.face=1;this.coyote=.1;this.extra=true;this.canDash=true;this.dashing=0
  this.buffer=0;this.jumpCD=0;this.flap=0
  clearKeys();this.setSection()
  this.tip(tr('已换层 · 向右继续','New level · Head right'),2300)
  this.renderHero(this.elapsed*.001)
  this.cam.fadeIn(260);bell()
 }
 resetAtLamp(){
  this.clearDebris()
  const p=this.c.path[this.cp],x=this.cp?p.x+p.w/2:135
  if(this.drill){this.drill.frames=this.drill.hits=0;this.trialWon=false}
  // Enter on the stable section, clear of the moving moon bridge seams.
  if(this.drill)this.b.reset(this.trial?700:315,this.trial?448:522)
  else this.b.reset(x,p.y-25)
  this.b.setAllowGravity(true)
  if(this.grove)this.grove.cut=this.cp>this.c.plan.grove.vine
  this.routeCue=null;this.doorReady=false
  this.setSection()
  Object.assign(this,{stun:0,flap:0,control:0,weak:0,recovery:0,jumpCD:0,coyote:.11,extra:true,canDash:true,dashing:0,cool:0,buffer:0,wasGround:false,dying:0,face:1})
  this.pulse=0;this.rest=0;resetPack(this);restoreDevices(this);resetFight(this);resetRooms(this)
  if(preview)rewindTrail(this)
  this.hero.visible=true;this.light.visible=true;this.lastStride=null;this.reaction=0;this.hero.actionFrame=-1
 }
 revive(manual=false){
  if(this.openingDoor||this.drill&&this.trialWon)return
  this.awaitHook=false
  if(this.area){this.area.reset();return}
  if(this.passage){this.passage.reset(this.b);return}
  if(this.dying||this.leaving)return
  if(preview)logPreview(this,manual?'manual_retry':'death',{hazard:this.hp?'fall':'hit',checkpoint:this.cp})
  if(!manual)this.falls++
  if(this.arena&&this.falls===3&&!this.assisted){
   const offer=this
   dialog(tr('开启战斗辅助？','Enable battle assist?'),tr('本场减少受伤，延长反击时间。图鉴和结局不受影响。','Lower damage and longer openings for this battle. Endings stay unchanged.'),[
    [tr('继续挑战','Retry'),resume],[tr('开启辅助','Enable'),()=>{offer.assisted=true;resume()}]],stageTitle(this.c.stageID),resume)
  }
  this.mark.clear();this.label.visible=false;this.thread.clear();this.dying=manual?.47:.87;this.hero.visible=false;this.shadow.visible=false;this.light.visible=false
  this.b.stop();this.b.setAllowGravity(false)
  burst(this,this.b.center.x,Math.min(678,this.b.center.y),23,manual?0xadefff:0xff919d,130)
  if(!manual){
   this.cam.shake(140,.004)
   flurry(this,this.b.center.x,Math.min(658,this.b.center.y),data.reduced)
   fx(337,72,.76,.074)
  }
  this.cam.fadeOut(manual?390:810,3,19,44)
 }
move(dt,t){
  const b=this.b,ground=b.blocked.down||b.touching.down,dir=this.axis*(Number(!!held.right)-Number(!!held.left)||stickAxis)
  this.ink.clear();this.thread.clear()
  this.cool-=dt;this.coyote-=dt;const lastBuffer=this.buffer;this.buffer-=dt
  if(preview&&this.attached&&held.hook&&(pressed.jump||pressed.dash))logPreview(this,'input_rejected',{action:pressed.jump?'jump':'dash',reason:'attached'})
  if(preview&&lastBuffer>0&&this.buffer<=0&&!ground&&this.coyote<=0&&(!data.feather||!this.extra||this.jumpCD>0))logPreview(this,'input_rejected',{action:'jump',reason:!data.feather?'locked':!this.extra?'spent':'cooldown'})
  if(this.grove)groveDevices(this,t)
  if(this.stun>0){
   if(pressed.jump&&this.stun<=.10)this.buffer=.12
   this.b.velocity.x*=.8;this.b.sustain(false);return
  }
  b.sustain(held.jump)
  if(swing(this,dt,dir)){devices(this,dt,t);this.interact(t);return}
  if(ground&&b.velocity.y>=0&&this.dashing<=0){
   this.coyote=.105;this.extra=true;this.canDash=true

   if(!this.wasGround){
    const heavy=this.lastStride?.vy>688
    burst(this,b.center.x,b.bottom,heavy?13:5,heavy?0xffd282:0x98fff2,heavy?78:35)
    if(heavy&&!data.reduced)this.cam.shake(64,.0016)
   }
  }
  this.wasGround=ground
  if(pressed.jump)this.buffer=.14
  if(dir&&this.dashing<=0)this.face=Math.sign(dir)
  if((this.idx||campaign&&campaignFlag(this))&&pressed.dash&&this.recovery<=0&&!(this.control>0&&this.affliction===3)&&this.canDash&&this.cool<=0){
   this.canDash=false;this.dashing=.192;this.cool=.88;this.coyote=0
   fx(660,117,.27,.053,0,'triangle');burst(this,b.center.x,b.center.y,14,0x60faff)
  }
  this.gliding=false
  if(this.dashing>0){
   this.dashing-=dt;b.setAllowGravity(false);b.setVelocity(this.face*1060,0)
   if(this.dashing<=0){b.setAllowGravity(true);b.setVelocity(this.face*375,0)}
  }else{
   if(ground)this.fly=0
   const brake=this.slick?0:surfaces[Math.max(0,floorType(this))][2]
   const goal=dir*(this.boosted?460:365)*(campaign?chargeDrag(this):1),acc=(this.fly>0&&dir&&Math.sign(b.velocity.x)===Math.sign(dir)&&Math.abs(b.velocity.x)>365?780:dir?(ground&&!this.slick&&dir*b.velocity.x<0?3800:3100):ground?brake:2130)*dt
   b.setVelocityX(b.velocity.x+clamp(goal-b.velocity.x,-acc,acc))
   if(this.buffer>0&&(this.coyote>0||(data.feather&&this.extra&&this.jumpCD<=0))){
    let second=this.coyote<=0
    if(second){this.extra=false;this.jumpCD=.95;this.flap=.32}
    this.buffer=0;this.coyote=0;b.leap(second)
    if(!second&&this.grove&&b.support===this.grove.spring){
     b.setVelocityY(-944);this.grove.lifted=true
     burst(this,b.center.x,b.bottom,12,0xffcb82)
    }
    fx(second?660:355,second?1318:780,.22,.028);burst(this,b.center.x,b.bottom,second?16:8,second?0xffdb7c:0x9bffff,second?82:36)
   }
   if((this.idx===2||this.z)&&held.jump){
    let wind=this.winds.find(w=>w.active!==false&&b.center.x>w.left&&b.center.x<w.right)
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
  if(b.bottom>746){
   if(sidePaths[this.c.stageID]){
    // A fall in a memory is a rewind, never a death or an assist trigger.
    this.resetAtLamp()
    this.tip(tr('回到记忆中的灯旁','Back at the memory lamp'))
    return
   }
   this.revive()
  }
  this.interact(t)
 }
 interact(t){
  blockSeal(this)
  const b=this.b,x=b.center.x,y=b.center.y
  if(this.dying||this.leaving)return
  for(let o of this.objects){
   let dx=Math.abs(x-o.x),dy=y-o.y
   if(o.gone||dx>1100)continue
   if(o.tag==='lamp'){
    o.aura.alpha=(o.lit?.83:.33)+Math.sin(t*3)*.11
    if(this.nextArea?.start===o.l.i||this.nextTurn?.lamp===o.l.i)continue
    if(!this.hunt&&!o.lit&&dx<86&&dy>-136&&dy<9&&(!preview||onLedge(this,o.l)&&o.l.i>this.cp)){
     this.cp=data.checkpoint=o.l.i;o.lit=true;if(campaign)markLantern(this);save();bell()
     burst(this,o.x,o.y-69,23);this.tip(persistent&&!readBlocked?tr('金灯已点亮　 ·　 进度已保存','Lantern lit   ·   Progress saved'):tr('金灯已点亮　 ·　 本次旅程有效','Lantern lit   ·   This session only'),1950)
    }
   }else if(o.tag==='end'){
    o.aura.alpha=.43+Math.sin(t*2)*.21
   }else if(o.tag==='thorn'){
    if(dx<73&&dy>-58&&dy<6){hurt(this);break}
   }else{
    const danger=hunt(this,o,t)
    if(Math.hypot(x-o.img.x,y-o.img.y)<46){
     if(this.dashing>0||(b.velocity.y>60&&y<o.img.y-12)){
      burst(this,o.img.x,o.img.y,18,0xff92f0,102);fx(500,145,.26)
      drop(this,o.img.x,o.img.y);o.img.destroy();o.aura.destroy();o.gone=true
      if(this.dashing<=0)b.setVelocityY(-580)
      this.canDash=true;this.extra=true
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
  gait(this,this.hero,b,t,1/60,this.face,data.reduced)
  // Keep the feet and collision body fixed through the eight blade poses.
  const pose=this.counter>0?(this.counter>.16?6:7):this.parry>0?(this.parry>.21?4:5):
   this.casting?(this.chargeReady?1:0):this.pulse>0?(this.pulse>.106?2:3):-1
  if(pose>=0&&this.stun<=0){
   const face=this.blade?.face??this.face
   const w=[94,104,139,108,99,105,127,94][pose],h=[95,97,90,92,94,93,102,96][pose]
   const reach=data.reduced?0:[-5,0,18,8,-4,-2,15,3][pose]
   const yaw=this.casting?this.aim:this.blade?.yaw
   this.hero.actionFrame=-1;this.hero.pose=26+pose
   this.hero.setTexture('blade').setDisplaySize(w,h).setFlipX(face<0)
    .setAngle(data.reduced||pose>=4?0:Math.sin(yaw??0)*face*30)
    .setPosition(x+face*reach,y-5)
   if(this.counter>0||this.landed&&this.pulse>0)this.light.setTint(0xffe391).setAlpha(.82)
  }
  contactArt(this)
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
  const resting=this.b.support
  if(resting?.extra && resting!==this.previousSurface){
   burst(this,this.b.center.x,resting.y,7,0x95ffdf,43)
   if(resting.recover!=null){
    const target=this.c.path[resting.recover]
    const left=target.x+target.w/2<this.b.center.x
    this.tip(left?tr('沿青光向左跳回树枝','Follow the mint lights back left'):tr('沿青光向右跳回树枝','Follow the mint lights back right'),1900)
   }
  }
  this.previousSurface=resting
  if(this.leaving){if((this.leaving-=dt)<=0)complete(this);return}
  if(this.dying){
   if((this.dying-=dt)<=0){this.resetAtLamp();if(preview)logPreview(this,'respawn_ready',{checkpoint:this.cp});this.cam.fadeIn(350,3,19,44)}
   else return
  }
  if(preview)for(const label of this.walls.values())label.visible=false
  blockSeal(this)
  this.doorReady=false
  const floor=this.b.support
  if(floor&&this.hunt&&this.nextTurn&&floor.i===this.nextTurn.lamp&&!this.attached&&this.stun<=0){
   // The temporary hunt must not advance the campaign or overwrite the fork save.
   this.doorReady=true
   this.doorLabel=tr('返回寻音起点','Retry note from lantern')
   if(pressed.pulse){
    const door=this.objects.find(o=>o.l===floor&&o.door).door
    this.openDoor(door,()=>{this.resetAtLamp();this.cam.fadeIn(210);bell()})
    return
   }
  }
  if(floor&&!this.hunt&&!this.attached&&!this.dying&&this.stun<=0){
   const exit=floor.tag==='end'&&(!this.melody||this.melody.open)&&!this.bird?.life&&!this.stag?.life
   const fork=this.nextArea?.start===floor.i&&!!this.nextArea
   const turn=this.nextTurn?.lamp===floor.i&&!!this.nextTurn
   if((fork||turn||exit)&&Math.abs(this.b.center.x-floor.x-floor.w/2)<=74){
    this.doorReady=true
    const boss=this.z===guardian&&!this.stag||wardens[this.z]&&!this.trial
    this.doorLabel=fork?tr('进入岔路','Explore fork'):turn?tr('换层','Change level'):
     boss?tr('挑战守关者','Face guardian'):tr('通关','Finish stage')
    if(pressed.pulse){
     if(exit){
      this.leaving=1.06;bell();clearKeys()
      burst(this,this.b.center.x,this.b.center.y,50,0xb8ffed,205)
      this.tweens.add({targets:this.hero,y:floor.y-103,alpha:0,scale:0,duration:810})
      this.cam.flash(670,162,250,236)
      return
     }
     const door=this.objects.find(o=>o.l===floor&&o.door).door
     this.openDoor(door,()=>{
      this.cp=data.checkpoint=floor.i;markLantern(this);bell()
      if(fork)this.enterArea()
      else{
       data.pendingPass=data.lantern;data.passStep=0;save()
       this.enterPass(this.nextTurn)
      }
     })
     return
    }
   }
  }
  combat(this,t,dt)
  if(this.z&&!this.trial&&!this.dying)echoes(this,t,dt)
  if(!this.dying)creatures(this,t,dt)
  if(!this.dying)this.move(dt,t);pressed={}
  if(this.passage||this.area)return
  if(this.hunt&&data.visit&&!this.returnToSeal&&this.b.center.x>this.melody.x-400){
   this.cp=data.checkpoint;this.hunt=null;this.resetAtLamp();return
  }
  if(this.returnToSeal){
   this.returnToSeal=false;this.hunt=null
   if(data.visit?.id===this.c.stageID){
    this.cp=data.checkpoint;this.resetAtLamp();this.area.say(this.basin?this.melody.open?tr('水已退 · 钟楼出口直通月门','Low tide · Tower exit leads to the moon gate'):tr('钟响 · 水位下降','Bell rung · Water recedes'):tr('音符已亮','Note lit'));return
   }
   this.cp=data.checkpoint=this.melody.gate.i;markLantern(this);save()
   this.resetAtLamp();this.hasWing=this.melody.open
   this.tip(this.melody.open?tr('音墙解除 · 星翎已就绪','Gate open · Wings ready'):tr('已回到音墙 · 继续追寻','Back at the gate · Seek another note'))
  }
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
if(readBlocked)loadWarning()
function start(){
 // Index zero is a real lamp on C1-04 and C3-03. Resume the validated
 // session directly rather than treating a zero checkpoint as a new run.
 if(data.active===0)launch(0,data.checkpoint,true,!!data.duel)
 else enterStory('C1-01')
}
function controls(){
 dialog(tr('操作指南','Controls'),touch?tr('拖动摇杆移动，轻触羽翼小跳，长按高跳。靠近门点进门。轻点扇刃点灯、敲钟或弹反金光。按住扇刃，用摇杆瞄准，变金后松手。按住牵丝摆荡，松手换环。拾取星翎后点击星翎键飞行。','Move with the stick. Tap Jump to hop, hold for height. Tap Enter at doors. Tap Blade to light or parry. Hold Blade and aim with the stick, release on gold. Hold Tether to swing, release to change rings. Tap Wing after pickup to fly.'):tr('A / D 移动，轻点空格小跳，长按高跳。门前按 F 进入。Shift 冲刺，长按空格滑翔。按住 E 摆荡，松手换环。轻点 F 点灯、敲钟或弹反金光。按住 F，WASD 瞄准，变金后松开。Q 用星翎，R 回灯，Esc 暂停。','A / D move. Tap Space to hop, hold for height or glide. F enters doors. Shift dashes. Hold E to swing. Tap F to light or parry. Hold F and aim with WASD, release on gold. Q uses Wings. R retries. Esc pauses.'),
 [[tr('返回','Return'),toHome]],profileTitle(),toHome)
}
return {
 get saveStatus(){return readBlocked?'temporary':!persistent?'failed':backupFailed?'primary-only':'saved'},
 get level(){return level},get state(){return state},get menu(){return menu},
 get track(){return track},get en(){return en},get touch(){return touch},get canQuit(){return !host.ios},
 get keys(){return held},get stick(){return [stickAxis,stickY]},
 data,hud,tr,language,credits,controls,cancelAttack,bestiary:()=>bestiary(),start,save,pause,toHome,stageTitle,
 map:()=>campaignMap(toHome),settings:()=>options(toHome),
 quit:()=>!host.ios&&state!=='stopped'&&dialog(tr('退出游戏？','Quit Game?'),bookTitle(),[[tr('取消','Cancel'),toHome],[tr('确认退出','Quit'),()=>{if(state!=='modal')return;save();ui('stopped');host.quit?.()}]],profileTitle(),toHome),
 key(k,on){
  if(state!=='play')return
  if(level.awaitHook&&k!=='hook'&&on&&k!=='left'&&k!=='right')return
  if(on&&!held[k])pressed[k]=true
  held[k]=on
 },
 joystick(x,y){stickAxis=x;stickY=y},
 step(){
  if(state!=='play')return
  const s=level
  if(s.drill){
   const boss=s.bird||s.stag
   if(s.trialWon){
    s.advance(1000/60);s.arena.step(1/60)
    if(!boss.departure)practiceResult(s)
    return
   }
   if(!s.dying&&boss.phase==='fight')s.drill.frames++
  }
  if(s.awaitHook){
   if(!held.hook)return
   s.awaitHook=false
  }
  if(s.openingDoor){s.doorStep();return}
  if(s.area){s.areaStep();return}
  if(s.passage){s.travel();return}
  if(!s.dying&&!s.leaving){
   s.b.step(s.c.width,s.c.ledges)
   const x=s.b.center.x
   const right=s.grove&&!s.grove.cut?Math.min(s.sectionRight-17,s.grove.x-40):s.sectionRight-17
   s.b.center.x=clamp(x,s.sectionLeft+17,right)
   if(s.b.center.x!==x)s.b.velocity.x=0
  }
  s.advance(1000/60)
  s.update(s.elapsed,1000/60)
 },
}
}
