const fs=require('fs'),sharp=require('sharp')
process.chdir(__dirname)
;(async()=>{
 fs.mkdirSync('runtime',{recursive:true})
 for(const key of ['autumn','rain','frost','moon']){
  const dest='runtime/bg_'+key+'_panorama.webp'
  const info=await sharp('../art/v3/panoramas/'+key+'.png').webp({quality:83,effort:5}).toFile(dest)
  if(info.width!==2172||info.height!==724||info.format!=='webp')throw Error(key)
  console.log(dest,info.size)
 }
 for(const key of ['ashwing','tidebreaker','frostweaver','moonkeeper']){
  const info=await sharp('../art/v3/battles/'+key+'.png').resize(1120,630).webp({quality:84,effort:5}).toFile('runtime/'+key+'.webp')
  if(info.width!==1120||info.height!==630||info.format!=='webp')throw Error(key)
 }
})()
