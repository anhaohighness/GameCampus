// Record one successful input replay, not a shortest path or human timing.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')

function audit(id,c){
 const events=new Map()
 const mark=(i,k)=>events.set(i,k)
 for(const [i,step] of c.steps.entries())if(step[3]&&step[3]!=='lamp')mark(i,step[3])
 for(const [i,kind] of c.enemies)mark(i,'foe'+kind)
 for(const [i] of c.anchors||[])mark(i,'hook')
 for(const i of c.wind||[])mark(i,'wind')
 for(const [kind,i] of c.notes?.keys||[])mark(i,kind)
 for(const [hub,a,b] of c.loops){mark(hub,'hub');mark(a,'seal');mark(b,'seal')}
 if(c.grove){
  mark(c.grove.vine,'vine')
  mark(c.grove.spring,'spring')
  mark(c.grove.thief,'thief')
 }
 const area=c.explore
 const expected=c.course.turns.filter(t=>!t.practiceOnly&&(t.lamp<area.start||t.lamp>area.end))
 const passages=new Set(),seen=new Set()
 let explored=false,prev=-1,empty=0,plain=0,repeat=0,last='',first=0
 const result={id,frames:0,empty:0,jumps:0,same:0,from:0,to:0,mechanic:'—',doors:expected.length}
 function reset(){empty=plain=repeat=0;last='';prev=-1}
 function frame(level,playing){
  if(!playing||level?.c.stageID!==id)return
  if(level.area){explored=true;reset();return}
  if(level.passage){passages.add(level.passage.turn.lamp);reset();return}
  if(level.trial||level.stag||level.leaving||level.openingDoor)return
  result.frames++
  const i=level.b.support?.i
  if(i!=null&&i!==prev){
   const kind=events.get(i)
   if(kind){
    repeat=last===kind?repeat+1:1;last=kind
    if(repeat>result.same){result.same=repeat;result.mechanic=kind}
    seen.add(kind)
    plain=empty=0;first=i
   }else{
    if(prev>=0)plain++
    result.jumps=Math.max(result.jumps,plain)
   }
   prev=i
  }
  // A lamp alone is not a new decision. Ignore combat, stopped time and menus.
  if(level.casting||level.attached||level.stun>0||events.has(i)){empty=0;return}
  if(Math.abs(level.b.velocity.x)>1||Math.abs(level.b.velocity.y)>1)empty++
  if(empty>result.empty){result.empty=empty;result.from=first;result.to=prev}
 }
 function finish(){
  assert.ok(explored,id+' skipped exploration')
  assert.deepEqual([...passages],expected.map(t=>t.lamp),id+' missed route change')
  if(id==='C1-01'){
   assert.ok(seen.has('vine')&&seen.has('spring'),'missing hollow interaction')
   assert.ok(result.jumps<=4,'repeated opening jumps')
  }
  if(id==='C1-02'){
   assert.ok(['swing','guard','perch'].every(k=>seen.has(k)),'missing bell encounter')
   assert.equal(c.loops.length,0)
  }
  if(id==='C3-03'||id==='C3-04'){
   assert.equal(passages.size,0,id+' repeated crossing')
   assert.equal(c.loops.length,0)
  }
  return result
 }
 return {frame,finish}
}

function report(rows){
 const out=['# 主路重复段检查','',
  '由 `node tests/native.cjs --route-report` 生成，采用含三段记忆的通关回放。时间按 60 Hz 计算，包含路上战斗。普通跳台列统计连续无标记落点，单纯存档灯不重置。重复列统计相邻事件落点中同类标签的连续次数，按首次达到峰值的类型列出。换层列仅计主流程实际经过的独立换层。','',
  '无事件移动是粗筛。统计离开标记平台后、下一个敌人或机关等标记前的移动帧，排除停留、施法、受击硬直和牵丝。平台索引从零开始，结束点取计时峰值时最近的落点。标签不能证明玩家实际完成了交互或感到无聊，仍需试玩。','',
  '| 关卡 | 主路秒 | 最长无事件移动秒 | 位置 | 普通跳台峰值 | 同类事件峰值 | 换层 | 建议 |',
  '| --- | ---: | ---: | --- | ---: | --- | ---: | --- |']
 for(const r of rows){
  const flags=[r.empty>480?'压缩行进':'',r.jumps>4?'打断连跳':'',r.same>2?'改变交互':''].filter(Boolean)
  out.push('| '+[r.id,(r.frames/60).toFixed(1),(r.empty/60).toFixed(1),r.from+' → '+r.to,r.jumps,r.same>1?r.mechanic+' × '+r.same:'—',r.doors,flags.join('、')||'人工复核'].join(' | ')+' |')
 }
 fs.writeFileSync(path.resolve(__dirname,'../design/gameplay/world-rework/replay.md'),out.join('\n')+'\n')
}
module.exports={audit,report}
