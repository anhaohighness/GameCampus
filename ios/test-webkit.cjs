'use strict'
const {webkit}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const start=require('./serve.cjs')
;(async()=>{
 const browser=await webkit.launch()
 let server
 try{
 for(const native of [true,false]){
  const viewport=native?{width:1194,height:778}:{width:844,height:390}
  const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1})
  const p=await context.newPage()
  p.setDefaultTimeout(12500)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,130))})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,145))})
  let save=''
  if(native){
   await p.exposeFunction('nativeWrite',s=>{save=s})
   await p.addInitScript(()=>{window.starNative=true;window.webkit={messageHandlers:{saveGame:{postMessage:s=>window.nativeWrite(s)}}}})
   await p.goto(pathToFileURL(path.join(__dirname,'Game','index.html')).href)
  }else{
   server=start('127.0.0.1')
   await new Promise(ok=>server.once('listening',ok))
   const url='http://127.0.0.1:8713/'
   assert.equal((await fetch(url+'DancingStar.swift')).status,404)
   assert.equal((await fetch(url,{method:'POST'})).status,404)
   await p.goto(url)
  }
  await p.waitForSelector('#play')
  await p.tap('#language')
  await p.tap('#play')
  await p.waitForFunction(()=>window.starSuspend&&state==='play'&&level.b.blocked.down)
  console.log('ready',native,await p.evaluate(()=>[en,touch,game.renderer.type,document.title]))
  const layout=await p.evaluate(()=>['#stage','#pause','#pulse','#jump','#hook','#stick'].map(k=>{
   const r=document.querySelector(k).getBoundingClientRect()
   return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height),r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1]
  }))
  console.log('controls',layout)
  assert(layout.every(r=>r[4]&&r[2]>0))
  await p.evaluate(()=>{
   for(const [i,k] of ['stick','jump'].entries()){
    const el=document.getElementById(k)
    // WebKit's automation protocol provides tap only. Exercise both held inputs together.
    el.setPointerCapture=()=>{}
    el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch',pointerId:i+1,clientX:el.getBoundingClientRect().right-3,clientY:el.getBoundingClientRect().top+el.getBoundingClientRect().height/2}))
   }
  })
  await p.waitForFunction(()=>stickAxis&&held.jump&&level.b.center.x>168&&level.b.bottom<515)
  await p.evaluate(()=>{for(const k of ['stick','jump'])document.getElementById(k).dispatchEvent(new PointerEvent('pointerup',{pointerId:1,bubbles:true,pointerType:'touch'}))})
  const atk=await p.locator('#pulse').boundingBox()
  await p.mouse.move(atk.x+atk.width/2,atk.y+atk.height/2)
  await p.mouse.down()
  await p.waitForFunction(()=>level.chargeReady)
  await p.mouse.up()
  await p.waitForFunction(()=>level.rest>0)
  await p.evaluate(()=>window.starSuspend())
  assert(await p.evaluate(()=>state==='modal'&&bgm.paused&&!stickAxis))
  await p.evaluate(()=>window.starActivate())
  await p.tap('#dialog button.primary')
  await p.waitForFunction(()=>state==='play')
  if(native){
   assert.equal(JSON.parse(save).language,'en')
   await p.addInitScript(seed=>{window.starSaveSeed=seed},Buffer.from(save).toString('base64'))
   await p.evaluate(()=>localStorage.clear())
  }else{
   await p.setViewportSize({width:390,height:844})
   await p.waitForFunction(()=>state==='modal'&&getComputedStyle(document.querySelector('#rotate')).display!=='none')
   await p.setViewportSize(viewport)
  }
  await p.reload();await p.waitForSelector('#play')
  assert(await p.evaluate(()=>en&&data.active===0))
  assert.deepEqual(errors,[])
  await context.close()
  console.log('PASS',native?'WK bridge mock':'Safari layout and private server')
 }
 }finally{if(server)server.close();await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,470));process.exitCode=1})
