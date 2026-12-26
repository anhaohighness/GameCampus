const fs=require('fs'),path=require('path')
process.chdir(__dirname)
const base=path.resolve('../..')+ '/'
const read=p=>fs.readFileSync(p,'utf8'),enc=p=>fs.readFileSync(base+p).toString('base64')
const art=Object.fromEntries(['forest','dawn','cave','p0','p1','p2','m0','m1','m2','m3','m4','bat','portal'].map(k=>[k,'data:image/webp;base64,'+enc('art/'+k+'.webp')]))
const out=read('study.html').replace('BRUSH_DATA',()=>enc('brush.woff2')).replace('ART_DATA',()=>JSON.stringify(art)).replace('GAME_SOURCE',()=>read('study.js')).replace('ENGINE_DATA',()=>read(base+'phaser.min.js').replace(/<\/script/ig,'<\\/script'))
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/index.html',out+'\n<!--'+read(base+'licenses.txt')+'-->')
console.log(Buffer.byteLength(out))
