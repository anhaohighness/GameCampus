const {chromium}=require('playwright-core'), assert=require('node:assert/strict')
const url=require('url').pathToFileURL(require('path').resolve('dist/index.html')).href
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))})
 await p.goto(url);await p.click('#play');await p.waitForSelector('#hud')
 await p.evaluate(()=>{
  game.loop.stop()
  let now=performance.now()
  window.step=(n=1)=>{while(n-->0)game.headlessStep(now+=1000/60,1000/60)}
  window.renderNow=()=>game.step(now+=1000/60,1000/60)
  window.check=(test,msg)=>{if(!test)throw Error(msg)}
  window.until=(f,msg)=>{for(let i=0;i<490;i++){if(f())return;step()}throw Error(msg)}
  const s=level,b=s.b
  step(40)
  check(s.trial&&!data.feather,'new game')
  push('pulse');step(24);lift('pulse');step()
  check(!s.landed&&s.rest>2&&s.feedback.includes('MISS'),'miss')
  push('pulse');step(24);lift('pulse');step()
  check(!s.casting&&s.rest<2.1,'cooldown')
  push('right');until(()=>b.center.x>272,'run')
  push('jump');step(12);lift('jump');step(7);push('jump');step()
  check(s.extra&&s.jumpCD===0,'premature double jump')
  lift('jump');until(()=>b.center.x>580,'enter');lift('right')
  check(s.bird.phase==='intro'&&!$('intro').hidden&&bgm===tracks[3],'intro')
  until(()=>s.bird.phase==='fight','intro timeout')
  step(10);push('pulse');step(24);renderNow()
 })
 await p.screenshot({path:'docs/duel.jpg',quality:93})
 console.log(await p.evaluate(()=>{
  const s=level,b=s.b,a=s.bird
  for(let i=5;i>0;i--){
   if(i<5){
    const old=a.round
    until(()=>a.round>old,'next attack')
    step(36);push('pulse');step(24)
   }
   lift('pulse');step()
   check(a.life===i-1&&s.landed,'hit '+i+' '+[b.center.x,b.center.y,a.img.x,a.img.y,a.clock,s.hp])
  }
  check(data.feather&&s.hp<100&&s.hp>0&&s.trialWon,'unlock')
  push('right');until(()=>b.center.x>1450,'run to gate')
  push('jump');step(21);lift('jump');step(2);push('jump');step()
  check(s.jumpCD>1.2&&b.velocity.y===-580,'weaker jump')
  lift('jump');until(()=>s.leaving>0,'gate')
  lift('right');until(()=>state==='modal','no exit')
  const hp=s.hp
  primary();step(20)
  check(!level.trial&&level.z===0,'main')
  return ['PASS prologue',hp,'HP']
 }))
 console.log(await p.evaluate(()=>{
  const s=level,b=s.b,l=s.c.path[0]
  b.reset(274,l.y-24);push('hook');step(3);push('jump');step(6)
  check(s.attached&&!s.jumpCD,'jump detached')
  lift('jump');lift('hook');step();check(!s.attached,'release')
  const stop=mat=>{
   s.resetAtLamp();l.material=mat;step(3)
   const x=b.center.x;b.setVelocityX(365);step(61)
   return Math.round(b.center.x-x)
  }
  const brake=surfaces.map((m,i)=>stop(i))
  check(new Set(brake).size===12&&brake[2]>brake[0],'brake '+brake)
  s.resetAtLamp();step(4);hurt(s,52);hurt(s,20);check(s.hp===48,'invulnerability')
  for(let i=0;i<4;i++){drop(s,b.center.x,b.center.y,i);step(35)}
  check(s.hp===83&&s.boosted&&s.slick&&s.hasWing,'loot')
  push('wing');step(2);lift('wing');check(s.flying>3.9&&!s.hasWing,'wing consumption')
  step(245);check(!s.flying,'flight duration')
  visit(13);step(10)
  level.helpTimer=8.95;step(6);check(level.gifts[0]?.ttl===6,'keeper aid')
  step(366);check(!level.gifts.length,'despawn')
  return ['PASS tether, braking, HP, drops, wings, timed aid',brake]
 }))
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,460));process.exitCode=1})
