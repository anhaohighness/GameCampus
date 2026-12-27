const fs=require('fs'),path=require('path')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8'),base=f=>fs.readFileSync(f).toString('base64')
const art={}
for(let f of fs.readdirSync('art'))if(!/^ledge(?:0|1|7|8|9|10|11)\.webp$/.test(f))art[path.parse(f).name]='data:image/webp;base64,'+base('art/'+f)
const fonts=['cinzel','cinzel-decorative','eb-garamond']
const css=fonts.map(f=>'@font-face{font-family:'+f+';src:url(data:font/woff2;base64,'+base('fonts/'+f+'.woff2')+')}').join('')
let html=read('shell.html').replace('/*FONT*/',base('brush.woff2')).replace('/*STYLES*/',()=>css+read('style.css'))
.replace('/*NOTICES*/',()=>[read('licenses.txt'),...fonts.map(f=>read('fonts/'+f+'-LICENSE.txt'))].join('\n')).replace('/*ENGINE*/',()=>read('phaser.min.js').replace(/<\/script/ig,'<\\/script'))
.replace('/*MEDIA*/',()=> 'const art='+JSON.stringify(art)+', score="data:audio/mpeg;base64,'+base('rain.mp3')+'";const suite='+JSON.stringify(['water','crown','raptor'].map(n=>'data:audio/mpeg;base64,'+base(n+'.mp3')))+';')
.replace('/*GAME*/',()=>read('chapters.js')+'\n'+['woods.js','mechanisms.js','echo.js','keeper.js','creatures.js','fight.js','journey.js'].map(read).join('\n')+'\n'+read('game.js').replace('/*LANG*/',()=>read('lang.js')))
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/index.html',html)
console.log('Built',Buffer.byteLength(html),'bytes')
