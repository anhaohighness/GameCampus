const {webkit}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
 const b=await webkit.launch()
 try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.on('pageerror',e=>console.error(e.message.slice(0,90)))
 await p.goto(require('url').pathToFileURL(path.resolve(__dirname,'dist/index.html')).href)
 await p.waitForFunction(()=>typeof gameScene!=='undefined'&&!!gameScene?.hero,null,{timeout:8000})
 await p.tap('[data-room="2"]')
 assert.equal(await p.evaluate(()=>gameScene.n),2)
 await p.waitForTimeout(250);await p.screenshot({path:'attack.jpg',quality:88})
 await p.tap('#jump')
 await p.waitForFunction(()=>gameScene.y<429,null,{timeout:1900})
 await p.tap('#reset')
 await p.tap('#brake')
 assert(!await p.evaluate(()=>loose))
 console.log('WebKit touch, jump, reset, inertia switch OK')
 }finally{await b.close()}
})().catch(e=>{console.log(e.message.slice(0,210));process.exitCode=1})
