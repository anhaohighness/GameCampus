'use strict'
// Rebuild from the game's Phaser sources, then add iOS-only input and persistence.
const fs=require('node:fs'), path=require('node:path')
process.chdir(__dirname)
if(fs.existsSync('../build.cjs'))require('../build.cjs')
process.chdir(__dirname)
let page=fs.readFileSync(process.argv[3]==='campaign'?'../dist/client/index.html':process.argv[2]==='--profile'?'../dist/'+process.argv[3]+'-preview.html':'../dist/index.html','utf8')
function substitute(before,after){
 if(!page.includes(before))throw new Error('iOS integration point changed: '+before.slice(0,48))
 page=page.replace(before,()=>after)
}
substitute('<title>',`<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Dancing Star">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: blob:; style-src 'unsafe-inline'; font-src data:; script-src 'unsafe-inline'; media-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'"><title>`)
substitute('</style>',`
html,body{-webkit-touch-callout:none;-webkit-text-size-adjust:100%;overscroll-behavior:none;position:fixed;inset:0}
body{padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}
#tools button{height:76px;width:76px}
#tools{right:24px;top:16px;gap:10px}
#tools svg{height:39px;width:39px}
.menu button{height:67px}
#pad button{touch-action:none;-webkit-tap-highlight-color:transparent}
#rotate{z-index:99;background:#031628;inset:0;height:100%;padding:40vh 6vw 0;font-size:5vw}
</style>`)
substitute("const fit=()=>{$('stage').style.transform='scale('+Math.min(innerWidth/1280,innerHeight/720)+') translate(-50%,-50%)'}",`
const fit=()=>{
 const box=getComputedStyle(document.body), pad=k=>window.starNative?0:parseFloat(box[k])||0
 const l=pad('paddingLeft'),r=pad('paddingRight'),top=pad('paddingTop'),bottom=pad('paddingBottom')
 const w=innerWidth-l-r,h=innerHeight-top-bottom
 const stage=$('stage')
 stage.style.left=(l+w/2)+'px';stage.style.top=(top+h/2)+'px'
 stage.style.transform='scale('+Math.min(w/1280,h/720)+') translate(-50%,-50%)'
}
`)
substitute("try{Object.assign(data,JSON.parse(localStorage.getItem(saveKey)||'{}'))}catch{persistent=false}",`
const nativeSave=(!preview||window.starProfile===profile)&&window.starNative&&window.webkit?.messageHandlers?.saveGame
try{
 const initial=nativeSave&&window.starSaveSeed?new TextDecoder().decode(Uint8Array.from(atob(window.starSaveSeed),c=>c.charCodeAt(0))):localStorage.getItem(saveKey)
 if(initial)Object.assign(data,JSON.parse(initial))
}catch{persistent=!!nativeSave}
`)
substitute("function save(){try{localStorage.setItem(saveKey,JSON.stringify(data))}catch{persistent=false}}",`
function save(){
 const snapshot=JSON.stringify(data)
 let written=false
 try{localStorage.setItem(saveKey,snapshot);written=true}catch{}
 try{if(nativeSave){nativeSave.postMessage(snapshot);written=true}}catch{}
 persistent=written
}
window.starSaveError=()=>{persistent=false}
`)
substitute('if(!document.documentElement.requestFullscreen', 'if(window.starNative||navigator.standalone||!document.documentElement.requestFullscreen')
substitute('let touch=matchMedia', 'let touch=!!window.starNative||navigator.maxTouchPoints>0||matchMedia')
substitute('function sound(){',`
let iosIdle=false
function sound(){
 if(iosIdle)return
`)
substitute("window.mobileBack=goBack",`
window.mobileBack=goBack
window.starSuspend=()=>{
 iosIdle=true;clearKeys()
 if(state==='play')pause()
 bgm.pause()
 if(ctx?.state==='running')ctx.suspend().catch(()=>{})
 save()
}
window.starActivate=()=>{
 iosIdle=false;fit()
 if(started&&state!=='modal'&&!document.hidden)sound()
}
addEventListener('pagehide',window.starSuspend)
addEventListener('pageshow',window.starActivate)
addEventListener('resize',()=>{if(innerWidth<innerHeight&&state==='play')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)window.starSuspend();else window.starActivate()})
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false})
`)
fs.mkdirSync('Game',{recursive:true})
fs.writeFileSync('Game/index.html',page)
console.log('iOS game',Buffer.byteLength(page),'bytes')
