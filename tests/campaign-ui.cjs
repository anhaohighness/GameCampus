const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path')
const url=require('url').pathToFileURL(path.resolve('dist/client/index.html')).href
;(async()=>{
 for(const engine of [chromium,webkit]){
 const chrome=engine===chromium
 const browser=await engine.launch(chrome?{executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']}:{})
 try{
 const p=await browser.newPage({viewport:chrome?{width:1280,height:720}:{width:844,height:390},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(9500)
 await p.goto(url);await p.tap('#chapters')
 assert.equal(await p.locator('[data-stage]').count(),15)
 assert.equal(await p.locator('[data-stage]:enabled').count(),1)
 const shot=async key=>{await p.waitForTimeout(450);if(chrome)await p.screenshot({path:'dist/homeward-'+key+'.jpg',quality:90})}
 await shot('start')
 await p.tap('[data-stage="C1-01"]');await p.waitForSelector('#hud')
 await p.evaluate(()=>{data.cleared=[...mainKeys,...Object.keys(sidePaths)];data.stage='C3-02';data.active=0;data.lantern='tower';data.feather=true;save()})
 await p.reload();await p.tap('#play');await p.waitForSelector('#hud')
 assert.deepEqual(await p.evaluate(()=>[level.z,level.cp,level.c.tier,data.memories]),[11,7,2,7])
 const boxes=await p.evaluate(()=>['jump','hook','dash','pulse'].map(k=>{let r=$(k).getBoundingClientRect();return [r.x,r.y,r.right,r.bottom]}))
 for(let [i,a] of boxes.entries())for(let b of boxes.slice(i+1))assert(a[0]>=b[2]||a[2]<=b[0]||a[1]>=b[3]||a[3]<=b[1])
 await shot('tower')
 await p.tap('#pause');await p.locator('#dialog button').nth(3).tap();await shot('map')
 assert.equal(await p.locator('[data-stage]:enabled').count(),15)
 await p.tap('[data-stage="C3-03"]');await p.waitForSelector('#hud')
 await p.tap('#language');await p.tap('#pause');await p.locator('#dialog button').nth(3).tap()
 await shot('en')
 assert(await p.evaluate(()=>[...document.querySelectorAll('#dialog button')].every(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&e.scrollWidth<=e.clientWidth+1})))
 await p.tap('[data-stage="C2-04"]');await p.waitForSelector('#hud')
 await p.evaluate(()=>{data.duel=true;save()})
 await p.reload();await p.tap('#play');await p.waitForSelector('#hud')
 assert.deepEqual(await p.evaluate(()=>[level.c.stageID,level.trial,level.bird.life]),['C2-04',true,7])
 await p.evaluate(()=>{data.stage='C3-04';data.duel=true;save()})
 await p.reload();await p.tap('#play');await p.waitForSelector('#hud')
 assert.deepEqual(await p.evaluate(()=>[level.c.stageID,level.stag.life,level.maxHP]),['C3-04',6,160])
 await shot('moon')
 assert.deepEqual(errors,[])
 console.log('PASS',engine.name(),'map, named lantern, touch, language, boss saves')
 }finally{await browser.close()}
 }
})().catch(e=>{console.error(e.stack.slice(0,480));process.exitCode=1})
