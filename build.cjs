const fs=require('fs'),path=require('path')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8'),base=f=>fs.readFileSync(f).toString('base64')
const profile=process.argv[2]==='--profile'?process.argv[3]:'legacy'
if(!['legacy','phase1','relay'].includes(profile))throw Error('Expected --profile phase1 or relay')
const preview=profile!=='legacy'
const sourceCommit='8051b74702fed2f95affbd9badb404824eeb8a5988244e7b1cb6aab0c7e66050'
const config='const profile='+JSON.stringify(profile)+',preview='+preview+',sourceCommit='+JSON.stringify(sourceCommit)+';\n'
const art={}
const sprites='bat dawn disc forest lamp leaves ledge2 ledge3 ledge4 ledge5 ledge6 m0 m1 m2 m3 m4 m5 p0 p1 p2 portal sentry thorns tide weaver'.split(' ')
if(!preview)sprites.push('cave')
for(const key of sprites)art[key]='data:image/webp;base64,'+base('art/'+key+'.webp')
if(preview)for(const region of profile==='relay'?['autumn','rain','frost','moon']:['autumn']){
 const key='bg_'+region+'_panorama',b=fs.readFileSync('runtime/'+key+'.webp')
 if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP'||b.toString('ascii',12,16)!=='VP8 '||(b.readUInt16LE(26)&16383)!==2172||(b.readUInt16LE(28)&16383)!==724)throw Error(key)
 art[key]='data:image/webp;base64,'+b.toString('base64')
}
const portraits={}
if(profile==='relay')for(const key of ['ashwing','tidebreaker','frostweaver','moonkeeper']){
 const b=fs.readFileSync('runtime/'+key+'.webp')
 if(b.toString('ascii',8,16)!=='WEBPVP8 '||b.readUInt16LE(26)!==1120||b.readUInt16LE(28)!==630)throw Error(key)
 portraits[key]='data:image/webp;base64,'+b.toString('base64')
}
const fonts=['cinzel','cinzel-decorative','eb-garamond']
const css=fonts.map(f=>'@font-face{font-family:'+f+';src:url(data:font/woff2;base64,'+base('fonts/'+f+'.woff2')+')}').join('')
let html=read('shell.html').replace('/*FONT*/',base('brush.woff2')).replace('/*STYLES*/',()=>css+read('style.css'))
.replace('/*NOTICES*/',()=>[read('licenses.txt'),...fonts.map(f=>read('fonts/'+f+'-LICENSE.txt'))].join('\n')).replace('/*ENGINE*/',()=>read('phaser.min.js').replace(/<\/script/ig,'<\\/script'))
.replace('/*MEDIA*/',()=> 'const portraits='+JSON.stringify(portraits)+';const art='+JSON.stringify(art)+', score="data:audio/mpeg;base64,'+base('rain.mp3')+'";const suite='+JSON.stringify(['water','crown','raptor'].map(n=>'data:audio/mpeg;base64,'+base(n+'.mp3')))+';')
.replace('/*GAME*/',()=>config+(preview?read('preview.js')+'\n':'')+read('chapters.js')+'\n'+['woods.js','mechanisms.js','echo.js','keeper.js','creatures.js','fight.js','journey.js'].map(read).join('\n')+'\n'+read('game.js').replace('/*LANG*/',()=>read('lang.js')))
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync(preview?'dist/'+profile+'-preview.html':'dist/index.html',html)
console.log('Built',Buffer.byteLength(html),'bytes')
