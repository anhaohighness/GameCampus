const {chromium}=require('playwright-core'),path=require('path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
 p.on('pageerror',e=>console.log('error',e.message.slice(0,150)))
 await p.goto(require('url').pathToFileURL(path.resolve(__dirname,'dist/index.html')).href)
 await p.waitForFunction(()=>typeof gameScene!=='undefined'&&gameScene?.blocks?.length,{},{timeout:6500})
 await p.waitForTimeout(500);await p.screenshot({path:'preview.jpg',quality:90})
 await p.tap('[data-room="1"]');await p.waitForTimeout(250);await p.screenshot({path:'music.jpg',quality:90})
 const c=await p.context().newCDPSession(p)
 const touch=(type,points)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 await touch('touchStart',[[130,606]]);await touch('touchMove',[[188,600]]);await touch('touchStart',[[188,600],[1162,610]])
 await p.waitForTimeout(220)
 console.log('touch',await p.evaluate(()=>[axis,gameScene.x,gameScene.y]))
 await touch('touchEnd',[])
 await p.waitForTimeout(130)
 console.log(await p.evaluate(()=>{
  game.loop.stop();const s=gameScene,stats=[]
  const tick=(n=1)=>{for(let i=0;i<n&&!s.won;i++)s.step(1/120)}
  function seek(dest){const dist=dest-s.x;axis=Math.sign(dist)*Math.min(1,Math.sqrt(Math.abs(dist)*2*1100)/365);if(Math.abs(dist)<4)axis=0}
  function run(dest){for(let i=0;i<190&&!s.won;i++){seek(dest);tick();if(Math.abs(dest-s.x)<6&&Math.abs(s.vx)<28)break}}
  function fly(dest,dbl=44){
    s.jumpBuffer=.14
    for(let i=0;i<196&&!s.won;i++){if(i===dbl)s.jumpBuffer=.14;seek(dest);tick();if(i>2&&s.on)break}
  }
  for(const use of [true,false]){
   loose=use;s.loadRoom(0);axis=1;tick(20);let a=s.x;axis=0;tick(45);stats.push([use,s.x-a])
  }
  loose=true
  const mark=()=>[s.t.toFixed(2),Math.round(s.x),Math.round(s.y),s.blocks.indexOf(s.on),s.route,s.seq,s.won,s.fails]
  s.loadRoom(0);run(212);fly(425);stats.push(mark());fly(651);stats.push(mark());fly(900);stats.push(mark());fly(1170);run(1174);stats.push(mark())
  s.loadRoom(0);run(220);fly(415);s.jumpBuffer=.14;for(let i=0;i<310;i++){seek(s.route?902:681);tick();if(s.route&&s.on)break};stats.push(['spring',...mark()]);fly(1170);run(1174);stats.push(['low',...mark()])
  s.loadRoom(1);run(167);fly(375);stats.push(mark());fly(564,999);stats.push(mark());if(s.on===s.blocks[2]){while(s.blocks[2].x<600&&s.windowLeft>0)tick();fly(909);stats.push(mark());fly(1166);run(1175);stats.push(mark())}
  s.loadRoom(2);beginShot();tick(10);releaseShot();stats.push(['early',s.cd])
  beginShot();tick(39);releaseShot();stats.push(['fired',s.cd,s.targets[0].dead]);run(210);fly(458);stats.push(mark());tick(200)
  for(let i=0;i<700;i++){if(!shotHeld)beginShot();tick();if(Math.abs(s.targets[1].y-(s.y-35))<25&&s.charge>=.32){releaseShot();break}}
  stats.push(['hit',s.targets[1].dead]);fly(745);stats.push(mark());fly(955);stats.push(mark());fly(1176);run(1193);stats.push(mark())
  return stats
 }))
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1})
