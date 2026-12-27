const {webkit}=require('playwright-core'),assert=require('node:assert/strict')
const url=require('url').pathToFileURL(require('path').resolve('ios/Game/index.html')).href
;(async()=>{
 const browser=await webkit.launch()
 try{
 for(const viewport of [{width:1194,height:778},{width:844,height:390}]){
 const p=await browser.newPage({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1})
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,100)))
 p.setDefaultTimeout(9500)
 await p.addInitScript(()=>{window.starNative=true})
 await p.goto(url);await p.waitForSelector('#play');await p.waitForTimeout(1200)
 const menu=async expected=>{
  const rows=await p.locator('#home .menu button').evaluateAll(els=>els.map(a=>{
   const r=a.getBoundingClientRect()
   return [a.textContent,r.top,r.bottom,r.width>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight]
  }))
  assert.deepEqual(rows.map(r=>r[0]),expected)
  assert(rows.every((r,i)=>r[3]&&(!i||r[1]>rows[i-1][2])))
 }
 const zh=['开始旅程','章节选择','操作说明','旅途指南','退出游戏']
 await menu(zh)
 await p.tap('#language');await menu(['Begin Journey','Chapters','Controls','Field Guide','Quit Game'])
 await p.tap('#language');await menu(zh)
 if(viewport.width>1000)await p.screenshot({path:'docs/ipad-home.jpg',quality:90})
 await p.tap('#controls');await p.waitForSelector('.keys')
 assert.equal(await p.locator('.keys span').count(),5)
 await p.tap('#dialog button')
 await p.tap('#quit');await p.tap('#dialog button.primary');await menu(zh)
 await p.tap('#play');await p.waitForSelector('#hud')
 await p.tap('#pause')
 await p.locator('#dialog .exitAction').tap()
 await p.tap('#dialog button.primary')
 await p.getByRole('button',{name:'返回主界面'}).tap()
 await p.waitForSelector('#home');await p.tap('#quit')
 await p.tap('#dialog .exitAction');await p.waitForSelector('#restartApp')
 await p.waitForTimeout(450)
 assert(await p.evaluate(()=>state==='stopped'&&tracks.every(a=>a.paused)&&!document.querySelector('#world canvas')&&$('dialog').textContent.includes('底部')))
 if(viewport.width>1000)await p.screenshot({path:'docs/ipad-end.jpg',quality:90})
 await p.tap('#restartApp');await p.waitForSelector('#play')
 assert.equal(await p.locator('#play').textContent(),'继续旅程')
 await p.tap('#play');await p.waitForSelector('#hud');await p.tap('#pause')
 await p.locator('#dialog .exitAction').tap();await p.locator('#dialog .exitAction').tap()
 await p.waitForSelector('#restartApp');assert.deepEqual(errors,[])
 console.log('PASS bilingual rows, controls, cancel / exit home and pause, reopen and resume',viewport)
 await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,600));process.exitCode=1})
