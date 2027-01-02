// Offline spatial review of the Creator level data. Dotted lines denote
// authored order only. They are not predictions of jump height or speed.
const fs=require('node:fs')
const levels=require('../assets/resources/data/campaign.json')
const svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1620 2340" width="1620" height="2340" font-family="Microsoft YaHei, PingFang SC, sans-serif">',
 '<rect width="1620" height="2340" fill="#081928"/>']
const draw=(s)=>svg.push(s)
function label(x,y,str,size,color){draw(`<text x="${x}" y="${y}" fill="${color}" font-size="${size}">${str}</text>`)}
function rect(x,y,w,h,col,r=3){draw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${col}"/>`)}
const gold='#ffcf70',green='#73e0bf',paper='#f3eee3',rose='#ff8e78',dim='#93adbf'
label(52,68,'舞星   /   星归     ·     平台展开图',38,paper)
label(52,107,'12 个主关    +    3 段记忆      ·      纵向等比例，横向按关卡长度缩放。虚线表示过关顺序。珊瑚点为小怪，紫色音符对应沉钟滩音墙。',20,dim)
;[[paper,'常规平台'],[rose,'碎裂、翻转或消隐'],[green,'下层返回点'],[gold,'存档灯']].forEach(([col,t],i)=>{
 const x=[696,895,1193,1420][i];rect(x,48,33,7,col);label(x+45,58,t,19,col)
})
let n=0
for(const id of [1,2,3].flatMap(c=>['01','02','03','04'].map(k=>'C'+c+'-'+k).concat('M'+c))){
 const c=levels[id],row=137+145*n++,x0=282,w=1282/(c.steps.at(-1)[0]+c.steps.at(-1)[1])
 const y=t=>row+8+t*.17,mid=([x,width])=>x0+(x+width/2)*w
 rect(38,row,1544,136,id.startsWith('M')?'#112f36':'#10273a',10)
 label(65,row+47,id,18,id.startsWith('M')?green:gold)
 label(65,row+86,c.name[0],24,paper)
 draw(`<polyline points="${c.steps.flatMap((a,i)=>{const loop=c.loops.find(q=>q[2]===i);return loop?[a,c.steps[loop[0]]]:[a]}).map(a=>mid(a)+','+y(a[2])).join(' ')}" stroke="#6b879c" stroke-width="1.8" stroke-dasharray="4 6" fill="none"/>`)
 for(const a of c.steps){
  const [x,len,h,k]=a,col=['break','phase','flip'].includes(k)?rose:paper
  rect(x0+x*w,y(h),len*w-1,6,col)
  if(k==='lamp'||k==='feather'){
   draw(`<circle cx="${mid(a)}" cy="${y(h)-11}" r="5" fill="${k==='lamp'?gold:green}"/>`)
  }
 }
 label(65,row+115,c.enemies.length+' 处遭遇',15,dim)
 if(c.notes){
  for(const [,i] of c.notes.keys){
   const a=c.steps[i]
   label(mid(a)-6,y(a[2])-15,'♪',19,'#ecadff')
  }
  const gate=c.steps[c.notes.gate]
  rect(x0+(gate[0]+gate[1]-40)*w,row+18,3,99,'#ecadff')
 }
 for(const [i] of c.enemies){
  const a=c.steps[i]
  draw('<circle cx="'+mid(a)+'" cy="'+(y(a[2])-9)+'" r="4" fill="'+rose+'"/>')
 }
 for(const [,left,top] of c.loops)for(const i of [left,top]){
  const a=c.steps[i]
  label(mid(a)-6,y(a[2])-3,'◆',13,green)
 }
 for(const [x,len,h,to] of c.safety){
  rect(x0+x*w,y(h),len*w,5,green)
  label(x0+(x+len/2)*w-6,y(h)-6,mid(c.steps[to])>x0+(x+len/2)*w?'↗':'↖',16,green)
 }
}
draw('</svg>')
fs.writeFileSync(__dirname+'/../docs/routes.svg',svg.join('\n')+'\n')

// A route strip reads in play order. The arrows are world headings, and
// each miniature plots actual landing positions in its own camera space.
svg.length=0
draw('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 2052" width="1440" height="2052" font-family="Microsoft YaHei, PingFang SC, sans-serif">')
rect(0,0,1440,2052,'#081928')
label(55,71,'舞星   /   星归     ·     行进路线',39,paper)
label(56,113,'按游玩先后排列。箭头标出横向路段的方向，金点为换层入口，青点为出口。',21,dim)
const challenges={collapse:'裂台',shaft:'缓降',gust:'逆风',gear:'钟楼',pursuit:'追逐',flood:'涨潮',thread:'牵丝',mirror:'镜像',night:'寻灯',thorn:'荆棘'}
const names={rise:'攀枝',spire:'登塔',fall:'跳落',well:'探井',crest:'越岭',loop:'回环'}
let row=0
for(const id of [1,2,3].flatMap(c=>['01','02','03','04'].map(k=>'C'+c+'-'+k).concat('M'+c))){
 const {name,course:{start,turns:all}}=levels[id],y=211+row++*123
 const turns=all.filter(t=>!t.practiceOnly)
 rect(38,y-57,1364,114,id.startsWith('M')?'#113039':'#10273a',12)
 label(68,y-11,id,19,id.startsWith('M')?green:gold)
 label(68,y+25,name[0],24,paper)
 if(all.length>turns.length)label(1110,y+44,'另有 '+(all.length-turns.length)+' 段仅供练习与旧档',16,dim)
 if(!turns.length){
  label(414,y+6,'主路 → '+levels[id].explore.name[0]+' → 终点',22,green)
  continue
 }
 const dx=972/turns.length
 for(let i=0;i<=turns.length;i++){
  const x=316+dx*i,dir=start*(-1)**i
  draw(`<path d="M${x-40*dir} ${y}h${80*dir}m${-13*dir} -11l${13*dir} 11l${-13*dir} 11" stroke="${dir===1?paper:green}" stroke-linecap="round" stroke-width="4" fill="none"/>`)
  if(i===turns.length)break
  const {kind,path,mode}=turns[i],cx=x+dx/2
  const p=levels[id].explore
  if(p&&turns[i].lamp>=p.start&&turns[i].lamp<=p.end){
   draw(`<path d="M${cx-38} ${y-10}l38 -26 38 26 -38 26Z" fill="none" stroke="#70e0c1" stroke-width="3"/>`)
   label(cx-44,y+45,'探索区折返',16,green)
   continue
  }
  const dots=path.map(([u,v])=>[cx+(u-640)*.106,y-53+v*.046])
  draw(`<polyline points="${dots.join(' ')}" stroke="#83afc7" stroke-width="2.5" fill="none"/>`)
  for(const [k,[u,v]] of dots.entries()){
   const last=k===dots.length-1
   draw(`<circle cx="${u}" cy="${v}" r="${!k?6:last?4:2}" fill="${!k?gold:last?green:paper}"/>`)
  }
  label(cx-44,y+45,names[kind]+' · '+challenges[mode],16,gold)
 }
}
draw('</svg>')
fs.writeFileSync(__dirname+'/../docs/courses.svg',svg.join('\n')+'\n')

svg.length=0
draw('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 2240" width="1500" height="2240" font-family="Microsoft YaHei, PingFang SC, sans-serif">')
rect(0,0,1500,2240,'#081928')
label(62,80,'舞星   /   星归     ·     探索区地图',42,paper)
label(64,132,'金色为入口，青色为出口，橙色为交互点。带金边的青点需要折返。青色虚线表示水镜、航线或浮台。',22,dim)
let idx=0
for(const id of [1,2,3].flatMap(c=>['01','02','03','04'].map(k=>'C'+c+'-'+k).concat('M'+c))){
 const p=levels[id].explore,x=47+idx%3*474,y=180+Math.floor(idx/3)*404
 idx++
 rect(x,y,452,380,id[0]==='M'?'#113039':'#10273a',16)
 label(x+24,y+42,id,20,gold)
 label(x+116,y+42,p.name[0],23,paper)
 const u=p.tiles.map(a=>a[0]),v=p.tiles.map(a=>a[1])
 const norm=(a,t)=>(t-Math.min(...a))/(Math.max(...a)-Math.min(...a))
 const dots=p.tiles.map(([cx,cy])=>[x+45+norm(u,cx)*362,y+88+norm(v,cy)*207])
 for(const pair of p.links){
   const [a,b]=pair.split('-').map(Number)
   draw(`<path d="M${dots[a]}L${dots[b]}" fill="none" stroke="#63849a" stroke-width="3"/>`)
 }
 const links=({mirror:[[1,11],[2,8],[3,10],[4,6]],ferry:[[5,7],[5,8]],river:[[6,8],[6,9]],tide:[[1,4],[9,4]]})[p.theme]||[]
 for(const [a,b] of links){
   const end=p.theme==='tide'?[dots[a][0],dots[b][1]]:dots[b]
   draw(`<path d="M${dots[a]}L${end}" fill="none" stroke="${green}" stroke-dasharray="6 5" stroke-width="2"/>`)
 }
 dots.forEach(([cx,cy],i)=>{
   const marker=links.some(([a,b])=>a===i||(p.theme==='mirror'&&b===i))||
     (p.theme==='web'&&i===1)||(p.theme==='temple'&&i===2)
   const role=p.tiles[i][3],col=role==='exit'?green:!i?gold:role||marker?rose:paper
   rect(cx-12,cy-4,24,8,col,3)
   if(!i)draw(`<circle cx="${cx}" cy="${cy}" r="17" stroke="${gold}" stroke-width="2" fill="none"/>`)
 })
 label(x+20,y+351,p.hint[0],18,dim)
}
draw('</svg>')
fs.writeFileSync(__dirname+'/../docs/exploration.svg',svg.join('\n')+'\n')
