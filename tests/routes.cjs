const {chromium}=require('playwright-core')
const path=require('path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.log('PAGE',e.message.slice(0,180)))
 await p.goto(require('url').pathToFileURL(path.resolve('dist/index.html')).href)
 await p.waitForSelector('#play',{timeout:8500})
 await p.click('#play');await p.waitForSelector('#hud')
 await p.evaluate(()=>{
  game.loop.stop();data.feather=true
  let clock=performance.now()
  function step(n=1){while(n-->0)game.headlessStep(clock+=1000/60,1000/60)}
  const act=(k,on)=>{if(on&&!held[k])push(k);if(!on&&held[k])lift(k)}
  window.route=(z,chapter=0)=>{
   if(chapter)launch(chapter,0)
   else visit(z)
   step(18)
   const s=level,b=s.b,c=s.c,dx=()=>Math.round(b.center.x)
   let at=0
   const threat=()=>(s.pack.some(o=>!o.gone&&(Math.hypot(dx()-o.px,b.center.y-o.py)<177||(o.bolt&&Math.hypot(dx()-o.bolt.x,b.center.y-o.bolt.y)<165)))||s.objects.some(o=>o.tag==='bat'&&!o.gone&&Math.hypot(dx()-o.img.x,b.center.y-o.img.y)<168))
   const tick=(dir=0,j=false,f=false,dash=false)=>{
    act('right',dir>0);act('left',dir<0);act('jump',j);act('pulse',f);act('dash',dash)
    step()
    if(s.dying)throw Error('death')
   }
   function walk(x){
    let sign=Math.sign(x-dx())
    for(let i=0;i<170&&(x-dx())*sign>0&&!s.leaving;i++)tick(sign,false,threat())
   }
   function jump(l,d,point,wind=false){
    let sign=Math.sign(point-dx()),rise=l.y-d.y,dist=Math.abs(point-dx()),dbl=dist>266-rise*.54||rise>128,boost=!wind&&chapter&&dist>460-rise*.28
    if(chapter===2&&d.i===7){boost=true;dbl=false;point=d.x+145}
    for(let n=0;n<180&&!s.leaving;n++){
     const rem=sign*(point-dx())
     tick(rem>26?sign:0,n===0||(wind&&rem>39)||(!wind&&dbl&&n===(rise>165?22:25)),threat(),boost&&n===(dbl?43:26))
     if(n>6&&b.blocked.down)break
    }
    if(!s.leaving&&Math.abs(b.bottom-d.y)>4)throw Error('missed jump to '+point+' y '+d.y)
   }
   function swingOver(l,d){
    for(let a of s.rings.filter(a=>a.required&&a.i===l.i)){
     let n=0
     while(dx()<a.x-295&&n++<100)tick(1)
     act('hook',true)
     for(let j=0;j<38&&!s.attached;j++)tick(1)
     if(!s.attached)throw Error('missed ring')
     n=0;while(s.angle<.55&&n++<100)tick(1)
     act('hook',false);tick(1)
    }
    for(let n=0;n<160;n++){
     tick(dx()<d.x+36?1:0,n===13&&b.bottom>d.y+44)
     if(b.blocked.down)break
    }
    if(Math.abs(b.bottom-d.y)>4)throw Error('missed landing')
   }
   function play(q){
    let cur=0
    const bell=j=>q.bells[j]
    const reach=idx=>{
     while(cur!==idx){
      const sign=Math.sign(idx-cur),src=bell(cur),dest=bell(cur+sign)
      walk(src.x+(sign>0?src.w-34:34));jump(src,dest,dest.x+dest.w/2);cur+=sign
     }
    }
    for(const v of q.code){
     reach(+v-1)
     while(s.rest>0)tick()
     tick();tick(0,false,true);tick()
    }
    if(q.played!==q.code.length)throw Error('chord '+q.played)
    reach(2)
   }
   try{
    if(s.stag){
     for(let n=0;n<3100&&s.stag.life;n++){
      const shot=s.stag.shots.find(p=>!p.back&&p.x>=dx())
      tick(dx()<315?1:0,shot&&!shot.gold&&shot.x-dx()<123,shot?.gold&&shot.x-dx()<157)
     }
     if(s.stag.life)throw Error('boss timeout')
    }
    for(let j=1;j<c.path.length;j++){
     at=j
     const l=c.path[j-1],d=c.path[j]
     const q=c.choirs?.find(q=>q.bells[0]===l)
     if(q){play(q);j++;continue}
     if(l.core){walk(l.core.x-38);while(s.rest>0)tick();tick();tick(0,false,true);tick()}
     walk(l.x+l.w-32)
     let target=d.x+(d.tag==='seed'?d.w*.5:d.tag==='thorn'?38:d.tag==='bat'?d.w-44:66)
     if(d.gap>500&&!c.wind?.includes(j))swingOver(l,d)
     else jump(l,d,target,c.wind?.includes(j))
     if(d.tag==='thorn'){walk(d.x+d.w/2-123);jump(d,d,d.x+d.w-41)}
    }
    walk(s.finish);step(chapter===2?465:85)
    if(state!=='modal')throw Error('no exit '+state)
    return [z,chapter,'OK',Math.round(s.elapsed),s.falls,s.hp,s.pack.length,s.objects.filter(o=>o.tag==='bat').length,s.gates.length,c.choirs?.length,c.wind?.length,c.orbs?.length]
   }catch(e){return [z,chapter,at,e.message,dx(),Math.round(b.bottom),c.path[at]?.tag||'',c.path[at]?.x,c.path[at]?.y, s.stag?.life]}
  }
 })
 for(const z of process.argv.slice(2).length?process.argv.slice(2).map(Number):[...Array(17).keys(),-1,-2]){
  const r=await p.evaluate(z=>window.route(Math.max(0,z),Math.max(0,-z)),z)
  console.log(...r);if(r[2]!=='OK')process.exitCode=1
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,600));process.exitCode=1})

