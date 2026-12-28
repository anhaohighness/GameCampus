// Campaign IDs, stage sources, biome, movement tier and named lanterns are explicit.
// Geometry uses the same coordinates as the Phaser one-way collision layer.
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
function campaignMap(cancel){
 const item=id=>{
  const open=available(id),done=data.cleared.includes(id)
  return '<button data-stage="'+id+'" '+(open?'':'disabled')+' class="'+(data.stage===id?'current':'')+'"><span>'+stageTitle(id)+'</span><i>'+(data.fireflies.includes(id)?'✦ ':'')+(done?'✓':!open?'◇':id==='C3-04'||wardens[storyBook[id][0]]?'♛':'✧')+'</i></button>'
 }
 const cards=['autumn','rain','moon'].map((key,i)=>'<span class="chapter"><b style="background-image:linear-gradient(0deg,#03192cce,transparent),url('+art['bg_'+key+'_panorama']+')">'+chapters[i].name+'</b>'+mainKeys.slice(i*4,i*4+4).map(item).join('')+item(['M1','M2','M3'][i])+'</span>').join('')
 dialog(tr('星归','Homeward'),'<span class="book">'+cards+'</span>',[[tr('返回','Return'),cancel],[tr('守卫图鉴','Guardians'),()=>folio(0,()=>campaignMap(cancel))],[tr('来路','Journal'),()=>storyLog(()=>campaignMap(cancel))]],bookTitle(),cancel)
 document.querySelectorAll('[data-stage]').forEach(btn=>btn.onclick=()=>enterStory(btn.dataset.stage))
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
 const cue=s.c.plan.cues?.filter(a=>x>=a[0]).at(-1)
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
