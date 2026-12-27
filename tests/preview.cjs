const {chromium}=require('playwright-core'), assert=require('node:assert/strict')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
 try{
 for(const mode of ['phase1','relay']){
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.log('PAGE',e.message.slice(0,180)))
 p.setDefaultTimeout(6500)
 await p.addInitScript(()=>localStorage.setItem('lumentide1',JSON.stringify({zone:8,reach:12,active:0,checkpoint:3,seeds:[7,5,1],memories:3,feather:true,language:'en',muted:true})))
 await p.goto(pathToFileURL(path.resolve('dist/'+mode+'-preview.html')).href)
 await p.click('#play');await p.waitForSelector('#hud')
 await p.evaluate(()=>{
  game.loop.stop()
  let clock=performance.now()
  function step(n=1){while(n-->0)game.headlessStep(clock+=1000/60,1000/60)}
  window.render=()=>game.step(clock+=1000/60,1000/60)
  const act=(k,on)=>{if(on&&!held[k])push(k);if(!on&&held[k])lift(k)}
  window.testRun=(z,opt={})=>{
   if(!opt.first)previewStart(z)
   step(55)
   let s=level,b=s.b,c=s.c,P=c.path,at=0,stage='start'
   const dx=()=>b.center.x
   const check=(ok,msg)=>{if(!ok)throw Error(msg)}
   const tick=(dir=0,j=false,f=false)=>{
    act('right',dir>0);act('left',dir<0);act('jump',j);act('pulse',f)
    step();check(!s.dying,'death')
   }
   function walk(to){
    const sign=Math.sign(to-dx())
    for(let i=0;i<300&&sign*(to-dx())>0&&!s.leaving;i++)tick(sign)
    check(s.leaving||sign*(to-dx())<=7,'blocked at '+Math.round(dx())+' to '+to)
   }
   function leap(src,d,pt,dbl=false){
    let sign=Math.sign(pt-dx())
    for(let n=0;n<115&&!s.leaving;n++){
     tick(sign*(pt-dx())>30?sign:0,n===0||dbl&&n===22)
     if(n>5&&b.blocked.down)break
    }
    check(s.leaving||Math.abs(b.bottom-d.y)<5,'target '+pt+' at y '+d.y)
   }
   function cross(src,d,pt){
    const sign=Math.sign(d.x-src.x)
    walk(src.x+(sign>0?src.w-23:23)-sign*(opt.early||0))
    pt??=d.x+(sign>0?72:d.w-72)
    leap(src,d,pt,src.y-d.y>131||data.feather&&Math.abs(pt-dx())>262-(src.y-d.y)*.46)
   }
   function swingTo(d,i){
    const series=s.rings.filter(r=>r.i===i)
    for(const r of series){
     stage='swing '+r.x
     if(dx()<r.x-295)walk(r.x-295)
     act('hook',true)
     for(let k=0;k<28&&!s.attached;k++)tick(1)
     check(s.attached===r,'failed catch')
     for(let n=0;n<90&&s.angle<(opt.angle||.55);n++)tick(1)
     check(r.lit,'ring locked')
     act('hook',false);tick(1)
    }
    stage='landing'
    for(let n=0;n<136;n++){
     tick(dx()<d.x+56?1:0,n===13&&b.bottom>d.y+12)
     if(b.blocked.down)break
    }
    check(Math.abs(b.bottom-d.y)<4,'missed landing '+d.x)
   }
   function light(w){
    stage='wick '+w.i
    walk(w.x-61)
    tick();tick(0,false,true);tick()
    check(w.lit,'unlit')
    for(let n=0;n<650&&!w.clear;n++){
     const o=w.guards.find(o=>!o.gone)
     const dist=o?o.img.x-dx():0
     const attackable=o&&Math.abs(dist)>64&&Math.abs(dist)<180
     const turn=o&&Math.sign(dist)!==s.face?Math.sign(dist):0
     tick(o&&Math.abs(dist)>198?Math.sign(dist):turn,false,s.rest<=0&&!!o&&(!s.casting||!s.chargeReady||!attackable))
    }
    tick()
    check(w.clear,'guards alive')
   }
   try{
    check(s.z===z,'route mismatch')
    const route=z===1&&opt.low?[...P.slice(0,5),...c.ledges.slice(-2),...P.slice(8)]:P
    for(let j=1;j<route.length&&!s.trial&&!s.stag;j++){
     let a=route[j-1],d=route[j]
     at=j;stage='cross'
     const wick=s.wicks.find(w=>w.l===a)
     if(wick&&!wick.automatic)light(wick)
     if(z===1&&opt.low&&j===5){
      walk(d.x+70);tick();check(Math.abs(b.bottom-d.y)<5,'miss low route')
     }else if(s.rings.some(r=>r.i===a.i&&r.required))swingTo(d,a.i)
     else if(a.x+a.w===d.x&&a.y===d.y)walk(d.x+30)
     else if(z===7&&j<=2){
      if(j===1)for(let n=0;n<100&&s.shifts[0].age%3.65<3.2;n++)tick()
      cross(a,d)
     }else cross(a,d,d.kind==='feather'?d.x+d.w/2:undefined)
    }
    if(!s.trial&&!s.stag){
     walk(s.finish);step(79)
     if(z===0)check(data.feather,'feather not earned')
     if(z!==2){check(state==='modal','no exit');return ['OK',z,Math.round(s.elapsed),s.hp,s.cp]}
     s=level;b=s.b;P=s.c.path;check(s.trial,'no boss')
    }
    if(s.bird){
     stage='arena'
     cross(P[0],P[1])
     walk(805)
     const a=s.bird
     check(bgm===tracks[z===9?2:3],'battle BGM')
     if(z!==2)return ['arena',z,a.phase]
     for(let n=0;n<2600&&a.life;n++){
      const delta=a.aim-dx(),sign=Math.sign(delta)
      const dodge=a.mode==='lock'&&Math.abs(delta)<90?(a.aim>900?-1:1):0
      tick(dodge||(a.mode==='rest'&&sign!==s.face?sign:0),false,a.mode==='rest'&&!a.spent&&s.rest<=0&&(!s.casting||!s.chargeReady))
     }
     check(!a.life&&a.round===4,'ashwing hp '+a.life+' round '+a.round)
     check(bgm===tracks[0],'battle exit')
     cross(P[1],P[2]);walk(s.finish);step(84);check(state==='modal'&&data.active===-1,'sample exit')
     return ['OK',z,'Ashwing',s.hp]
    }
    check(s.stag&&bgm===tracks[2],'moon BGM')
    return ['arena',z,'stag']
   }catch(e){return ['FAIL',z,at,stage,e.message,Math.round(dx()),Math.round(b.bottom),s.hp,s.cp]}
  }
 })
 const runs=mode==='phase1'?[[0,{first:true}],[0,{early:11}],[1],[1,{low:true,angle:.51}],[2]]:[[3,{first:true}],[7],[7,{angle:.6}],[12],[3,{angle:.62}],[6],[9],[13]]
 for(const [z,opt] of runs){
  const result=await p.evaluate(([z,opt])=>testRun(z,opt),[z,opt])
  console.log(mode,...result);if(result[0]==='FAIL')process.exitCode=1
 }
 assert.equal(await p.evaluate(()=>localStorage.getItem('lumentide1')),JSON.stringify({zone:8,reach:12,active:0,checkpoint:3,seeds:[7,5,1],memories:3,feather:true,language:'en',muted:true}))
 await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,590));process.exitCode=1})
