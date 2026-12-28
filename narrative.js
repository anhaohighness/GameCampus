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
