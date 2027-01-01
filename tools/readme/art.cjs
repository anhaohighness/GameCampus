const fs = require('node:fs')
const sharp = require('sharp')
const opentype = require('opentype.js')
const ch = opentype.loadSync('assets/resources/fonts/Ma Shan Zheng.ttf')
const en = opentype.loadSync('assets/resources/fonts/Cinzel.ttf')
const artFiles = require('../resources.cjs').indexResources('art')
const art = name => sharp(artFiles.get(name))
const embed = async source => {
  const data = await source.toBuffer()
  return `data:image/${data[0]===137?'png':'jpeg'};base64,${data.toString('base64')}`
}
// Convert the display type to outlines so a phone needs neither game font.
function title(text, x, y, size, gap, font=ch, fill='url(#gold)'){
  const glyphs = Array.from(text).map(c=>font.charToGlyph(c))
  const widths = glyphs.map(g=>g.advanceWidth*size/font.unitsPerEm)
  let left = x-(widths.reduce((a,b)=>a+b,0)+(glyphs.length-1)*gap)/2
  const d=glyphs.map((g,i)=>{
    const p=g.getPath(left,y,size)
    left+=widths[i]+gap
    return p.toPathData(1)
  }).join('')
  return `<path fill="${fill}" d="${d}"/>`
}
const many = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function svg(name,label,w,h,content,css='',width=w){
  fs.writeFileSync(`docs/${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title">
<title id="title">${label}</title>
<defs>
 <linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fffde7"/><stop offset=".55" stop-color="#ffedbb"/><stop offset="1" stop-color="#edb960"/></linearGradient>
 <radialGradient id="light"><stop stop-color="#ffeb91" stop-opacity=".9"/><stop offset=".25" stop-color="#ffba49" stop-opacity=".5"/><stop offset="1" stop-color="#f49c32" stop-opacity="0"/></radialGradient>
 <path id="star" d="M0-15Q1-1 10 0Q1 1 0 15Q-1 1-10 0Q-1-1 0-15" fill="#fff4b4"/>
</defs>
<style>
@keyframes glow{0%,100%{opacity:.32}52%{opacity:1}}
@keyframes rise{from{transform:translateY(5px)}to{transform:translateY(-7px)}}
.light{animation:glow 3.4s ease-in-out infinite}
.drift{animation:rise 4s ease-in-out infinite alternate}
${css}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${content}
</svg>\n`)
}
function stars(n,w,h){
  return many(n,i=>{
    const x=(i*349+17*i*i+79)%w,y=(i*251+7*i*i+51)%h
    if(w===1440 && x>104 && x<606 && y>80 && y<555)return ''
    const scale=i%5===0?1:.28+(i%7)*.04
    return `<g transform="translate(${x} ${y}) scale(${scale})"><g class="light" style="animation-delay:-${i%13*.25}s"><circle r="21" fill="url(#light)"/><use xlink:href="#star"/></g></g>`
  })
}
function ornament(x,y,r){
  return `<g transform="translate(${x} ${y})" fill="#ffdf96">
    <path d="M-12 0l12-10 12 10-12 10ZM-22 0l-${r} -1v2ZM22 0l${r} -1v2Z"/>
    <circle cx="-24" r="3"/><circle cx="24" r="3"/>
  </g>`
}
async function cover(){
  const artUrl=await embed(art('forest').resize(1440).jpeg({quality:90}))
  const moth=await embed(art('m0').extract({left:0,top:0,width:276,height:260}).resize(192).png({palette:true}))
  svg('aurora','舞星 · The Dancing Star',1440,644,`
<defs>
  <linearGradient id="night">
    <stop stop-color="#000a1b" stop-opacity=".56"/><stop offset=".24" stop-color="#041429" stop-opacity=".76"/>
    <stop offset=".52" stop-color="#03152a" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="fade" x2="0" y2="1"><stop stop-color="#030b21" stop-opacity=".16"/><stop offset=".42" stop-color="#081c33" stop-opacity="0"/><stop offset="1" stop-color="#040c22" stop-opacity=".42"/></linearGradient>
</defs>
<image width="1440" height="810" y="-11" xlink:href="${artUrl}"/>
<rect width="1440" height="644" fill="url(#fade)"/>
<rect width="1440" height="644" fill="url(#night)"/>
<g class="drift">${stars(46,1440,644)}</g>
<g stroke="#ffd786" stroke-width="1.5" fill="none" opacity=".85">
  <path d="M45 16H1395Q1395 45 1424 45V599Q1395 599 1395 628H45Q45 599 16 599V45Q45 45 45 16Z"/>
  ${many(4,i=>`<path transform="translate(${i%2*1440} ${i>1?644:0}) scale(${i%2?-1:1} ${i>1?-1:1})" d="M9 92V9H92M15 15l13 4-9 9Z"/>`)}
</g>
<g transform="translate(355 145)">
  <circle r="72" fill="url(#light)" class="light"/>
  <path fill="url(#gold)" d="M-36-21A37 37 0 0 0 36-21A39 39 0 1 1-36-21M-47 0l-10-5-138 5 138-1-1 5ZM47 0l10-5 138 5-138-1 1 5Z"/>
  <use xlink:href="#star" transform="translate(0 -13) scale(1.4)" class="light"/>
</g>
${title('舞星',355,373,209,12)}
${title('THE DANCING STAR',355,458,39,6,en)}
${ornament(355,511,105)}
<g transform="translate(785 430)">
  <path d="M-266 126C-182 55-136 169-22 8" stroke="#ffda72" fill="none" stroke-width="2" opacity=".48"/>
  ${many(23,i=>`<g transform="translate(${-255+i*10} ${108+Math.sin(.3*i)*9-Math.pow(i/23,5)*78+(i*23%37)-17})"><circle r="${i%4+1}" fill="#fff3b0" class="light" style="animation-delay:-${i*.21}s"/></g>`)}
  <g class="drift">
    <circle r="140" fill="url(#light)" opacity=".7"/>
    <image x="-86" y="-80" width="172" height="162" xlink:href="${moth}"/>
  </g>
</g>`)
}
async function features(){
  let content=`<rect width="1440" height="374" fill="#061126"/>
<defs><linearGradient id="veil" x2="0" y2="1">
<stop stop-color="#041631" stop-opacity=".15"/><stop offset=".37" stop-color="#06172e" stop-opacity="0"/>
<stop offset=".8" stop-color="#041225" stop-opacity=".92"/><stop offset="1" stop-color="#041225"/>
</linearGradient></defs>`
  for(const [i,theme] of ['autumn','frost','moon'].entries()){
    const image=await embed(art(`bg_${theme}_panorama`).extract({left:[80,573,109][i],top:0,width:929,height:724}).resize(670).jpeg({quality:87}))
    const particles=many(10,j=>{
      const x=(53+j*147+j*j*2)%480,y=10+(j*71)%180
      return `<g transform="translate(${x} ${y})"><g class="${['leaf','rain','meteor'][i]}" style="animation-delay:-${j*.63}s">${[
        '<path fill="#ff9862" d="M-11-6Q0-8 10 5Q-1 10-11-6"/>',
        '<path stroke="#dcfaff" stroke-width="2" d="M-2 6L2-6"/>',
        j%3?'<use xlink:href="#star" transform="scale(.5)"/>':'<path stroke="#fff7cb" stroke-width="2" d="M-24 8L32-11"/>'
      ][i]}</g></g>`
    })
    content+=`<svg x="${i*480}" width="480" height="374" overflow="hidden">
<image width="480" height="374" xlink:href="${image}" preserveAspectRatio="xMidYMid slice"/>
${particles}
<rect width="480" height="374" fill="url(#veil)"/>
<path d="M11 362V40q29 0 29-29H440q0 29 29 29V362Z" stroke="#ffdc8d" stroke-opacity=".76" stroke-width="1.6" fill="none"/>
${title(['探索','穿行','交锋'][i],240,292,66,6)}
${title(['EXPLORE','TRAVERSE','FIGHT'][i],240,337,23,5,en)}
</svg>\n`
  }
  svg('features','探索 · 穿行 · 交锋',1440,374,content,`
@keyframes fall{from{transform:translate(-32px,-65px) rotate(-45deg);opacity:0}30%,65%{opacity:.95}to{transform:translate(56px,121px) rotate(125deg);opacity:0}}
@keyframes rain{from{transform:translate(20px,-70px);opacity:0}40%{opacity:.9}to{transform:translate(-24px,137px);opacity:0}}
@keyframes shoot{0%,68%{opacity:0}70%{transform:translate(145px,-55px);opacity:0}78%{opacity:.85}91%,100%{transform:translate(-155px,55px);opacity:0}}
.leaf{animation:fall 6.5s ease-in-out infinite}.rain{animation:rain 1.9s linear infinite}.meteor{animation:shoot 7s linear infinite}`)
}
async function pair(i){
  const names=['烬羽巡猎者','潮汐铠王','镜霜织母','守月之鹿']
  const keys=['ASHWING','TIDEBREAKER','FROSTWEAVER','MOON KEEPER']
  const cards=[]
  for(let k=i;k<i+2;k++){
    const color=['#ff996a','#69f6e0','#b4b3ff','#ffdc89'][k]
    const shade=['#8e3241','#116170','#4a4191','#90592c'][k]
    const left=[0,628,0,0][k],top=Math.ceil(1254*k/4)
    const image=await embed(art('guardians').extract({left,top,width:313,height:313}).png({palette:true,quality:95}))
    cards.push(`<svg width="400" height="464" x="${(k-i)*400}">
<defs><radialGradient id="bg${k}" cy=".41" r=".59"><stop stop-color="${shade}"/><stop offset=".87" stop-color="#071326"/></radialGradient></defs>
<rect width="400" height="464" fill="url(#bg${k})"/>
<g stroke="${color}" fill="none">
 <path d="M14 451V93Q14 55 105 40L200 12L295 40Q386 55 386 93V451Z" stroke-width="1.7" opacity=".85"/>
 <circle cx="200" cy="193" r="123" stroke-width="1" opacity=".6"/>
 <circle cx="200" cy="193" r="134" stroke-dasharray="2 8" opacity=".65" stroke-width="3"/>
 <path d="M34 193H366M200 36V330" opacity=".48"/>
 <path d="M200 23l9 15-9 15-9-15Z" fill="${color}"/>
</g>
${stars(12,392,332)}
<g class="drift" style="animation-delay:-${k*1.8}s"><image x="44" y="30" width="312" height="312" xlink:href="${image}"/></g>
${title(names[k],200,386,48,2)}
${title(keys[k],200,426,20,4,en,color)}
</svg>`)
  }
  svg(i?'summit':'valley',names.slice(i,i+2).join(' · '),800,464,cards.join('\n'),'',384)
}
async function build(){
  svg('crest','星翎',520,40,`<g transform="translate(260 20)" fill="#c69443">
  <path d="M-27 0L-248-1L-27 1L-24 4L-20 0L-24-4ZM27 0L248-1L27 1L24 4L20 0L24-4Z"/>
  <path d="M-17-8Q-8-4-9 6Q-16 4-17-8M17-8Q8-4 9 6Q16 4 17-8"/>
  <path class="light" d="M0-18Q1-6 8 0Q1 6 0 18Q-1 6-8 0Q-1-6 0-18"/>
</g>`,'',350)
const poses=await Promise.all([[12,21,274,269],[332,39,278,247],[649,9,263,268]].map(([left,top,width,height])=>
    embed(art('heroMoves').extract({left,top,width,height}).resize(94).png({palette:true}))))
  svg('flight','舞星沿星光飞过',800,78,`
  <g stroke="#bb8f54" stroke-width="1.4" fill="none">
    <path d="M5 48Q115 16 220 43T400 40T580 40T795 43" opacity=".62"/>
    <path d="M5 51Q115 24 220 47T400 40T580 43T795 43" opacity=".3"/>
  </g>
  ${many(7,i=>`<g transform="translate(${100*i+100} ${[31,40,55,40,32,44,53][i]})"><path fill="#c4903a" d="M0-8Q1-1 5 0Q1 1 0 8Q-1 1-5 0Q-1-1 0-8Z"/></g>`)}
  <g class="fly"><circle cx="400" cy="39" r="40" fill="url(#light)"/>
  ${poses.map((data,i)=>`<image class="wing${i}" x="366" y="5" width="68" height="68" opacity="${i?0:1}" xlink:href="${data}"/>`).join('')}
  </g>`,`
  @keyframes fly{0%,23%,100%{transform:translate(0,0)}39%{transform:translate(170px,-6px)}56%{transform:translate(361px,1px);opacity:1}60%{transform:translate(400px,1px);opacity:0}61%{transform:translate(-400px,1px);opacity:0}66%{transform:translate(-343px,-3px);opacity:1}82%{transform:translate(-180px,5px)}}
  @keyframes flap{0%,32%{opacity:1}33%,100%{opacity:0}}
  .fly{animation:fly 12s linear infinite}
  .wing0,.wing1,.wing2{animation:flap .57s steps(1) infinite}
  .wing1{animation-delay:-.38s}.wing2{animation-delay:-.19s}`,430)
  await cover()
  await features()
  if(process.argv.includes('--gallery')){
    await pair(0)
    await pair(2)
  }
}
build().catch(e=>{console.error(e);process.exitCode=1})
