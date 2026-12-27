const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs')
const here=require('node:path').resolve
const dir=process.env.SHOTS||'dist/views'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 for(const engine of [chromium,webkit]){
 const ios=engine===webkit
 const browser=await engine.launch(ios?{}:{executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1194,height:778},hasTouch:true,...(ios?{isMobile:true}:{})})
 p.setDefaultTimeout(10000)
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,160)))
 await p.goto(require('url').pathToFileURL(here(ios?'ios/Game/index.html':'dist/relay-preview.html')).href)
 await p.tap('#chapters');await p.tap('#folio')
 for(let i=0;i<4;i++){
  await p.locator('.folio').evaluate(el=>el.decode())
  assert(await p.evaluate(()=>Array.from(document.querySelectorAll('#dialog button,.folio')).every(el=>el.getBoundingClientRect().bottom<=innerHeight)))
  if(!ios)await p.screenshot({path:dir+'/guardian-'+i+'.jpg',quality:82})
  await p.locator('#dialog button').nth(i===3?2:1).tap()
 }
 await p.tap('[data-map="3"]');await p.waitForSelector('#hud')
 await p.waitForTimeout(450)
 await p.tap('#language');await p.tap('#pause');await p.locator('#dialog button').first().tap()
 await p.setViewportSize({width:390,height:844});await p.setViewportSize({width:844,height:390})
 if(await p.locator('#veil').isVisible())await p.locator('#dialog button').first().tap()
 console.log(engine.name(),'gallery, touch, locale, pause, resize',await p.evaluate(()=>[profile,bgm.currentTime,bgm.paused,state]))
 if(!ios){
  await p.setViewportSize({width:1280,height:720})
  await p.evaluate(()=>{
   game.loop.stop()
   let clock=performance.now()
   window.step=(n=1)=>{while(n-->0)game.headlessStep(clock+=1000/60,1000/60)}
   window.paint=()=>game.step(clock+=1000/60,1000/60)
   window.loadTrail=z=>{previewStart(z);step(70)}
   window.capture=f=>{
    const s=level,c=s.cam
    c.scrollX=f*Math.max(0,s.c.width-c.width)
    s.b.reset(c.scrollX+520,408)
    scenery(s,0,4)
    const bg=s.bg
    if(!Number.isFinite(bg.x)||bg.x>0||bg.y>0||bg.x+bg.displayWidth<c.width-.01||bg.y+bg.displayHeight<c.height-.01||bg.scaleX!==bg.scaleY)throw Error('invalid crop')
    const old=state;state='still';paint();state=old
    return [bg.x,bg.y,bg.texture.key]
   }
  })
  for(const z of [2,3,7,12]){
   await p.evaluate(z=>loadTrail(z),z)
   let i=0,offsets=[]
   for(const f of [0,.25,.5,.75,1,.5,0]){
    const crop=await p.evaluate(f=>capture(f),f);offsets.push(Math.abs(crop[0])===0?0:crop[0])
    await p.screenshot({path:dir+'/crop-'+z+'-'+i+++'.jpg',quality:74})
   }
   assert.deepEqual(offsets,[0,-232,-464,-696,-928,-464,0].map(x=>x||0))
   console.log('crop',z,offsets.join('/'))
  }
  console.log(await p.evaluate(()=>{
   const ok=(v,m)=>{if(!v)throw Error(m)}
   loadTrail(3)
   let s=level,w=s.wicks[0]
   s.c.width=1000;capture(0);s.c.width=4450
   s.b.reset(w.edge+4,486);step();ok(!w.clear&&s.b.center.x<w.edge,'locked gate')
   s.b.reset(w.x,486);step(3);push('pulse');step();lift('pulse');step()
   ok(w.clear&&s.rest===0,'tap')
   s.revive(true);step(33);ok(!w.clear&&!s.dying,'reset')
   const pad=s.shifts[0];s.b.reset(pad.l.x+70,pad.l.y-24);step(9);ok(pad.hit,'flip')
   const before=pad.age;pause();step(16);ok(pad.age===before,'pause');primary()
   step(94);ok(!pad.l.floor.body.enable,'flip collision')
   step(110);ok(pad.l.floor.body.enable,'respawn')
   loadTrail(12);s=level;w=s.wicks[0]
   s.b.reset(w.x,486);step(3);push('pulse');step();lift('pulse');step(65)
   ok(w.guards.length===1&&!w.clear,'spawn')
   s.revive(true);step(34);ok(!w.guards.length&&!s.objects.some(o=>o.wick),'stale guard')
   loadTrail(2);s=level
   const a=s.fragile[0];s.b.reset(a.l.x+100,a.l.y-24);step(117);ok(!a.l.floor.body.enable,'breaking')
   step(168);ok(a.l.floor.body.enable,'regrow')
   previewStart(2,0,true);step(64);s=level;s.b.reset(700,449);step(35)
   ok(bgm===tracks[3]&&tracks[0].paused,'soundtrack')
   return 'PASS gate, tap, retry, paused flip, summon reset, collapse, boss track'
  }))
  await p.waitForTimeout(850)
  assert(await p.evaluate(()=>bgm.currentTime>0&&!bgm.paused&&tracks.filter(t=>!t.paused).length===1))
  await p.tap('#audio');assert(await p.evaluate(()=>bgm.paused))
  console.log('PASS audible track clock advancing, one channel, mute')
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
 }
})().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
