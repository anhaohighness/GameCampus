// Offline spatial review of the Creator level data. Dotted lines denote
// authored order only. They are not predictions of jump height or speed.
const fs=require('node:fs')
const levels=require('../assets/resources/campaign.json')
const svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1620 2340" width="1620" height="2340" font-family="Microsoft YaHei, PingFang SC, sans-serif">',
 '<rect width="1620" height="2340" fill="#081928"/>']
const draw=(s)=>svg.push(s)
function label(x,y,str,size,color){draw(`<text x="${x}" y="${y}" fill="${color}" font-size="${size}">${str}</text>`)}
function rect(x,y,w,h,col,r=3){draw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${col}"/>`)}
const gold='#ffcf70',green='#73e0bf',paper='#f3eee3',rose='#ff8e78',dim='#93adbf'
label(52,68,'舞星   /   星归     ·     关卡剖面',38,paper)
label(52,107,'12 个主关    +    3 段记忆      ·      纵向等比例，横向按关卡长度缩放。虚线表示过关顺序。珊瑚点为小怪，青色菱形为回环星印，紫色音符对应音墙。',20,dim)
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
