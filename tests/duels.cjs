const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
 p.setDefaultTimeout(9500)
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,200)))
 await p.goto(pathToFileURL(path.resolve('dist/client/index.html')).href)
 await p.click('#play');await p.waitForSelector('#hud')
 await p.evaluate(()=>{
  game.loop.stop()
  let clock=performance.now()
  window.step=(n=1)=>{while(n-->0)game.headlessStep(clock+=1000/60,1000/60)}
  window.renderNow=()=>game.step(clock+=1000/60,1000/60)
  step(60)
 })
 for(const [i,keys] of ['d','ds','s','sa','a','aw','w','wd'].entries()){
  await p.evaluate(()=>{level.resetAtLamp();step(10)})
  for(const k of 'f'+keys)await p.keyboard.down(k)
  await p.evaluate(()=>step(24))
  if(keys==='wd'){await p.evaluate(()=>renderNow());await p.screenshot({path:'dist/homeward-aim.jpg',quality:89})}
  await p.keyboard.up('f')
  const result=await p.evaluate(i=>{
   step()
   const s=level,a=s.blade,phi=i*Math.PI/4
   const inArc=theta=>insideBlade(s,a.x+160*Math.cos(theta),a.y+160*Math.sin(theta))
   return [inArc(phi),inArc(phi+.7),inArc(phi-.7),s.b.blocked.down,s.rest]
  },i)
  assert.deepEqual(result,[true,false,false,true,.6])
  for(const k of keys)await p.keyboard.up(k)
 }
 const speed=await p.evaluate(()=>{
  const s=level
  s.resetAtLamp();step(6);push('right');step(13);push('pulse')
  const v=[]
  for(let i=0;i<6;i++){v.push(Math.round(s.b.velocity.x));step(6)}
  lift('pulse');lift('right')
  return v
 })
 assert(speed.every((v,i)=>!i||v<speed[i-1]))
 console.log('PASS eight-way aim, arc, no jumping, gradual braking',speed)
 await p.evaluate(()=>{
  data.cleared=mainKeys.slice();data.feather=true
  window.encounter=(z,hp)=>{
   enterStory(idFor(z),0,true);step(45)
   const s=level
   if(s.bird){s.b.reset(791,449);s.bird.life=hp;step(145)}
   else s.stag.life=hp
   const a=s.bird||s.stag
   const count=z===2?201:z===6?159:z===9?153:155
   step(count);renderNow()
   if(!a.life||s.dying||s.bird&&a.tier!==bossTier(z,hp))throw Error('unexpected tier '+z)
   return [z,hp,a.tier,s.bird?s.bird.img.angle:s.stag.mask.angle]
  }
 })
 for(const z of [2,6,9,13]){
  const result=[]
  for(const hp of [z===2?5:6,3,1]){
   result.push(await p.evaluate(([z,hp])=>encounter(z,hp),[z,hp]))
   if(hp===1)await p.screenshot({path:'dist/homeward-boss-'+z+'.jpg',quality:86})
  }
  console.log('tiers',result)
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,520));process.exitCode=1})
