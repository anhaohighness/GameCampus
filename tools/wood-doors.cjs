// Original pixel scenery. Run node tools/wood-doors.cjs to rebuild the two
// registered sprite layers for each biome. Coordinates are in campaign pixels.
const fs=require('node:fs'),z=require('node:zlib'),path=require('node:path')
function u32(n){const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b}
function chunk(key,b){
 const p=Buffer.concat([Buffer.from(key),b])
 let h=-1
 for(const byte of p){
  h^=byte
  for(let j=0;j<8;j++)h=(h>>>1)^((h&1)?0xedb88320:0)
 }
 return Buffer.concat([u32(b.length),p,u32(~h)])
}
let w,h,buf
function start(width,height){w=width;h=height;buf=Buffer.alloc((4*w+1)*h)}
function save(key){
 const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([u32(w),u32(h),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',z.deflateSync(buf,{level:9})),chunk('IEND',Buffer.alloc(0))])
 fs.writeFileSync(path.resolve(__dirname,'../assets/resources/art/world/doors/'+key+'.png'),png)
}
function dot(x,y,c){
 x=Math.round(x);y=Math.round(y)
 if(x>=0&&x<w&&y>=0&&y<h)buf.writeUInt32BE(c*256+255,(4*w+1)*y+1+x*4)
}
function rect(x,y,a,b,c){for(let u=0;u<a;u++)for(let v=0;v<b;v++)dot(x+u,y+v,c)}
function oval(x,y,a,b,c){
 for(let j=-b;j<=b;j++)for(let i=-a;i<=a;i++)if(i*i*b*b+j*j*a*a<=a*a*b*b)dot(x+i,y+j,c)
}
function line(x,y,u,v,c){
 const n=Math.max(1,Math.abs(u-x),Math.abs(v-y))
 for(let j=0;j<=n;j++)dot(x+(u-x)*j/n,y+(v-y)*j/n,c)
}
let seed=803
function rnd(n){seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
const palettes=[
 ['24121d 451c22 723124 98472a bb6330 de8a42 ffbd68','501227 932025 ce3420 ef5220 ff8c28 ffd35e'],
 ['0a1422 102332 193941 245457 347578 589894 a9c6a2','0e302e 195038 34733c 60a245 9fc858 d6e680'],
 ['101b39 21365b 42618a 728fa8 99bcca badadc fbf8e2','296493 519ace 93d3f1 bdedff e2fdff ffffff'],
 ['100e29 1c1640 2c2054 443072 5a4591 7962b7 a88fde','251643 462075 722da4 9f4bcd d783f6 ffbaff']
]
const colors=s=>s.split(' ').map(x=>parseInt(x,16))
for(const [i,pair] of palettes.entries()){
 const [wood,leaves]=pair.map(colors)
 const metal=colors(i<2?'211321 53322b 91552d de9433 ffce5f fff8c6':'141630 303669 7581a6 a6c3e0 e0f5ff ffffff')
 // Two-tone bevels, streaks, end cuts and knots follow the direction of the grain.
 function beam(x,y,a,b,horizontal=false,shade=0){
  const put=(u,v,c)=>dot(x+(horizontal?v:u),y+(horizontal?u:v),c)
  for(let v=0;v<b;v++)for(let u=0;u<a;u++){
   const edge=Math.min(u,a-u-1,v,b-1-v)
   const grain=Math.floor(u+1.7*Math.sin(.19*v+x)+.8*Math.sin(v*.29+u))
   const k=edge===0?0:u===1||v===1?5:u===a-2||v===b-2?1:
    Math.max(1,Math.min(6,shade+3+(grain%5===0?-1:0)+(grain%4===1?1:0)+(rnd(12)===0?1:0)))
   put(u,v,wood[k])
  }
  if(b<15)return
  const d=Math.floor(a/2),e=6+rnd(b-12)
  for(let t=-7;t<=7;t++){
   put(d+Math.round(Math.sin(t*.45)),e+t,wood[1])
   put(d+2+Math.round(Math.sin(t*.45)),e+t,wood[4])
  }
 }
 function bolt(x,y){
  oval(x,y,2,2,metal[0]);oval(x,y-1,1,1,metal[3]);dot(x,y-2,metal[5])
 }
 function frond(x,y,angle,len){
  for(let j=0;j<len;j++){
   const r=Math.sin(Math.PI*j/len)*(i===0?4:3)*(i===0&&j%4===2?1.55:1)
   for(let k=-Math.ceil(r);k<=Math.ceil(r);k++){
    const u=x+Math.cos(angle)*j-Math.sin(angle)*k,v=y+Math.sin(angle)*j+Math.cos(angle)*k
    dot(u,v,leaves[Math.abs(k)>=Math.ceil(r)?0:k===0?5:k<0?3+rnd(2):1+rnd(2)])
   }
  }
 }
 start(96,112)
 for(let y=18;y<107;y++)for(let x=16;x<80;x++){
  const shaft=Math.max(0,1-Math.abs(x-48)/34)*(y-18)/90
  dot(x,y,[0x130f20,0x281728,0x492333,0x874137,0xcc683a,0xffbf58][Math.floor(shaft*6)])
 }
 for(const x of [9,73]){
  beam(x,15,14,92)
  for(const y of [27,88]){
   rect(x-1,y,16,7,metal[0]);rect(x,y+1,14,4,metal[2]);rect(x,y+1,13,1,metal[4]);bolt(x+7,y+3)
  }
  for(let k=0;k<3;k++)beam(x-4+k*2,99-k*5,22-4*k,8,true)
 }
 beam(5,103,86,8,true)
 for(let x=11;x<85;x++)dot(x,103,metal[4])
 beam(6,11,84,13,true);beam(3,8,90,7,true,1)
 for(const side of [-1,1]){
  const x=48+side*32
  if(i===2){
   for(let t=0;t<40;t++){
    const y=Math.floor(5+Math.sin(.32*t)*1.7+Math.sin(.91*t))
    rect(48+t*side,y,2,10,leaves[1]);rect(48+t*side,y,2,7,leaves[3]);rect(48+t*side,y,2,3,leaves[5])
   }
   for(let n=0;n<6;n++){
    const u=x+side*(n*5-13),len=5+rnd(14)
    for(let j=0;j<len;j++){rect(u-1,14+j,j<len/2?4:2,1,leaves[2]);dot(u,14+j,leaves[5])}
   }
  }else{
   for(let t=0;t<24;t++){
    const u=48+side*(9+rnd(30)),v=9+rnd(10)
    frond(u,v,rnd(64)/10,6+rnd(8))
   }
   const len=i===1?62:24
   for(let y=18;y<len+18;y++){
    const u=x+side*(5+4*Math.sin(y*.25))
    dot(u,y,leaves[1]);dot(u+1,y,leaves[3])
    if(y%5===1)frond(u,y,(y%2===1?.6:2.4),6+rnd(6))
   }
  }
  for(let j=0;j<10;j++)frond(x+side*4,104,3.2+rnd(30)/10,6+rnd(10))
  if(i===1||i===3)for(let t=0;t<5;t++){
   const u=x+side*(t-2),v=12+t*2
   oval(u,v,3,3,i===1?0x4496ff:0xb760e1);oval(u-1,v-1,1,1,0xffefbc)
  }
 }
 for(let k=12;k>0;k--)for(let t=-k;t<=k;t++)dot(48+t,14+(k-Math.abs(t)),metal[1])
 for(let k=0;k<=12;k++){
  const dy=12-k
  for(let j=-dy;j<=dy;j++)for(const side of [-1,1])
   dot(48+side*k,14+j,k+Math.abs(j)>10?metal[3]:wood[1])
 }
 if(i===3){oval(47,14,6,7,metal[4]);oval(50,12,5,6,wood[1])}
 if(i===2)for(const [a,b] of [[0,8],[6,4],[6,-4]])line(48-a,14-b,48+a,14+b,0xedffff)
 if(i===0)for(const a of [3.45,4.7,5.95])frond(48,17,a,9)
 if(i===1){oval(48,16,4,4,0x47b7c7);line(48,8,44,16,0x72ffff);line(48,8,52,16,0x72ffff);dot(46,15,0xffffff)}
 save('doorFrame'+i)
 start(52,78)
 for(let j=0;j<5;j++)beam(j*10,0,j===4?12:11,78,false,[0,1,0,-1,0][j])
 for(const y of [11,61]){
  for(let u=0;u<32;u++){
   const r=u<9?4:u>22?Math.min(32-u,u-20):2
   rect(u,y-r,1,2*r+2,metal[0]);rect(u,y-r+1,1,2*r-1,metal[2]);dot(u,y-r+1,metal[4])
  }
  for(const u of [4,18,26])bolt(u,y)
 }
 oval(39,39,8,11,metal[0]);oval(39,37,7,8,metal[2])
 for(let k=0;k<48;k++){
  const a=k*Math.PI/24,x=39+6*Math.cos(a),y=40+7*Math.sin(a)
  oval(x,y,2,2,metal[1])
 }
 for(let k=0;k<48;k++){
  const a=k*Math.PI/24,x=39+6*Math.cos(a),y=40+7*Math.sin(a)
  oval(x,y,1,1,metal[3]);dot(x,y-1,metal[5])
 }
 bolt(39,33)
 save('doorLeaf'+i)
}
