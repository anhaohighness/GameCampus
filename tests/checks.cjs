const {chromium}=require('playwright-core')
const path=require('path'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,128)))
 await p.goto(require('url').pathToFileURL(path.resolve('dist/index.html')).href)
 await p.waitForSelector('#play')
 await p.click('#play');await p.waitForSelector('#hud')
 const shot=async name=>{await p.waitForTimeout(790);await p.screenshot({path:'docs/'+name+'.jpg',quality:88})}
 await p.evaluate(()=>{data.feather=true;data.reach=13;data.memories=3;visit(13)})
 await shot('keeper')
 await p.click('#pause');await p.locator('#dialog button').nth(3).click()
 await shot('map')
 await p.click('[data-land="1"]');await p.waitForFunction(()=>level.z===1)
 await p.evaluate(()=>{level.cp=level.c.choirs[0].bells[0].i-1;data.checkpoint=level.cp;save();level.resetAtLamp()})
 await p.click('#language');await p.waitForTimeout(850);await shot('chimes')
 const box=await p.locator('#pulse').boundingBox()
 await p.mouse.move(box.x+50,box.y+50);await p.mouse.down();await p.waitForFunction(()=>level.charge>=.32);await p.mouse.up();await p.waitForTimeout(80)
 assert(await p.evaluate(()=>level.rest>0))
 const cp=await p.evaluate(()=>level.cp)
 await p.reload();await p.click('#play');await p.waitForSelector('#hud')
 assert.deepEqual(await p.evaluate(()=>[level.z,level.cp,en,data.memories]),[1,cp,true,3])
 console.log('PASS touch pulse, map, language, restart at lantern')
 await p.evaluate(()=>{game.loop.stop()})
 const results=await p.evaluate(()=>{
  let now=performance.now(),tested=0
  const steps=n=>{while(n-->0)game.headlessStep(now+=1000/60,1000/60)}
  const tally={bat:0,ram:0,wing:0,flower:0,locks:0,plates:0,chords:0,embers:0,wells:0}
  const check=(ok,msg)=>{if(!ok)throw Error(msg)}
  for(let z=0;z<=16;z++){
   visit(z);steps(8)
   const s=level,c=s.c,b=s.b
   const barriers=[]
   for(const m of s.pack)tally[['ram','wing','flower'][m.kind]]++
   tally.bat+=s.objects.filter(o=>o.tag==='bat').length
   for(const q of s.gates){
    if(q.a){tally.locks++;barriers.push(q.x)}
    else{tally.plates++;barriers.push(q.x)}
   }
   for(const q of c.choirs||[]){tally.chords++;barriers.push(q.end)}
   for(const i of c.orbs||[]){tally.embers++;barriers.push(c.path[i].core.x+55)}
   for(const w of s.winds){tally.wells++;barriers.push(w.right-15)}
   if(s.stag)barriers.push(715)
   for(const x of barriers)for(const height of [125,280,410]){
    // Give the double jump a stronger run-up than normal horizontal speed.
    clearKeys();s.resetAtLamp();b.reset(x-35,height);b.setVelocity(750,-120);push('right');push('jump')
    steps(2);lift('jump');steps(2);push('jump');steps(9)
    check(b.center.x<x,'bypass '+z+' '+x+' '+height)
    tested++
   }
   if(z===1){
    const q=c.choirs[0],l=q.bells[2]
    s.resetAtLamp();clearKeys();b.reset(l.x+100,l.y-24);steps(3);push('pulse');steps(1)
    check(q.played===0,'wrong note accepted')
    pause();const frozen=s.elapsed;steps(20);check(frozen===s.elapsed,'pause');primary()
   }
   if(z===13){
    check(s.hp===140,'memory bonus')
    s.revive();steps(46);check(s.stag.life===6&&s.hp===140,'boss reset')
   }
  }
  return {tested,tally}
 })
 console.log(JSON.stringify(results));assert(!errors.length,errors.join(','))
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,480));process.exitCode=1})

