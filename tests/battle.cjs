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
  check(!s.trial&&!data.feather&&s.c.rooms[0].first,'first route')
  push('pulse');step(24);lift('pulse');step()
  check(!s.landed&&s.rest>2&&s.feedback.includes('MISS'),'miss')
  push('pulse');step(24);lift('pulse');step()
  check(!s.casting&&s.rest<2.1,'cooldown')
  push('jump');step(12);lift('jump');step(7);push('jump');step()
  check(s.extra&&s.jumpCD===0,'premature double jump')
  lift('jump');step(34)
  const r=s.c.rooms[0]
  b.reset(r.steps[0].x+195,502);step(23);renderNow()
 })
 await p.screenshot({path:'docs/turn.jpg',quality:92})
 console.log(await p.evaluate(()=>{
  let count=0,folds=0,decks=0
  data.feather=true
  for(let z=0;z<17;z++){
   visit(z);step(8)
   const s=level,c=s.c,b=s.b
   check(bgm===tracks[c.theme.music],'music '+z)
   check(c.ledges.every(l=>l.material===c.theme.mat||l.material===5&&c.plates.includes(l.i)),'palette')
   for(const r of c.rooms){
    if(r.fold)folds++;else decks++
    for(const y of [67,268,390]){
     const x=r.fold||r.press?r.lock:r.X+465
     b.reset(x-29,y);b.setVelocity(900,0)
     push('right');step(8);lift('right')
     check(b.center.x<x&&!r.done,'bypass '+z+' '+r.kind);count++
    }
   }
  }
  visit(0);step(8)
  const s=level,r=s.c.rooms[1]
  s.b.reset(r.X+136,r.Y-24);step(28);push('pulse');step(28);renderNow()
  return {count,folds,decks}
 }))
 await p.screenshot({path:'docs/relay.jpg',quality:92})
 for(const z of [2,6,9]){
  await p.evaluate(z=>{
   clearKeys();data.zone=z;launch(0,0,true,true);step(40)
   const s=level,b=s.b
   push('right');until(()=>b.center.x>272,'run')
   push('jump');step(16);lift('jump')
   until(()=>b.center.x>580,'enter');lift('right')
   check(s.bird.phase==='intro'&&!$('intro').hidden&&bgm===tracks[s.c.theme.music],'intro')
   until(()=>s.bird.phase==='fight','intro timeout')
   step(12);push('pulse');step(25);renderNow()
  },z)
  await p.screenshot({path:'docs/'+({2:'duel',6:'tide',9:'frost'})[z]+'.jpg',quality:92})
  console.log(await p.evaluate(z=>{
   const s=level,a=s.bird,b=s.b
   for(let i=a.life;i>0;i--){
    lift('pulse');step()
    check(a.life===i-1&&s.landed,'hit '+i+' '+[b.center.x,b.center.y,a.img.x,a.img.y,a.clock,s.hp])
    if(!a.life)break
    const old=a.round
    const span=(z===9?3.86:z===6?4.32:4.26)-(a.life<=2?.61:0)
    if(z===6){
     until(()=>a.clock>span*.53,'wave')
     push('jump');step(7);lift('jump')
    }
    if(z===9){
     until(()=>a.aim!=null,'mark')
     push('right');step(17);lift('right');step(22)
     push('left');step(25);lift('left');step(3);push('right');step(7);lift('right')
    }
    until(()=>a.round>old,'cycle timeout')
    step(39);push('pulse');step(21)
    const side=a.img.x>b.center.x?'right':'left'
    push(side);step(2);lift(side)
   }
   check(s.hp>0&&s.trialWon,'win')
   push('right');until(()=>b.center.x>1450,'run to gate')
   push('jump');step(21);lift('jump');step(2);push('jump');step()
   check(s.jumpCD>1.2&&b.velocity.y===-580,'weaker jump')
   lift('jump');until(()=>s.leaving>0,'gate')
   lift('right');until(()=>state==='modal','no exit')
   check(data.reach>=z+1&&!data.duel,'result')
   return ['Boss',z+1,'PASS',s.hp,'HP']
  },z))
 }
 await p.evaluate(()=>{visit(0);step(12)})
 console.log(await p.evaluate(()=>{
  const s=level,b=s.b,l=s.c.path[0]
  b.reset(s.rings[0].x-259,s.rings[0].y+184);push('hook');step(3);push('jump');step(6)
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
