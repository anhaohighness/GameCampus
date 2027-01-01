// Convert the original short WebAudio gestures into offline sound effects for JSB.
const fs=require('node:fs'),path=require('node:path')
const out=path.join(__dirname,'../assets/resources/audio')

for(const [name,from,to,sec] of [['leap',355,745,.22],['hit',523,1160,.17],['hurt',231,72,.23],['roll',660,117,.27],['shine',760,1150,.14],['blade',750,133,.22],['charge',262,660,.32],['bell',880,882,1]]){
 const hz=22050,n=Math.round(hz*sec),a=Buffer.alloc(44+n*2)
 a.write('RIFF');a.writeUInt32LE(a.length-8,4);a.write('WAVEfmt ',8)
 a.writeUInt32LE(16,16);a.writeUInt16LE(1,20);a.writeUInt16LE(1,22)
 a.writeUInt32LE(hz,24);a.writeUInt32LE(hz*2,28);a.writeUInt16LE(2,32);a.writeUInt16LE(16,34)
 a.write('data',36);a.writeUInt32LE(n*2,40)
 let p=0
 for(let i=0;i<n;i++){
  p+=2*Math.PI*from*(to/from)**(i/n)/hz
  const t=i/hz,amp=Math.min(1,t/.012)*Math.exp(-5*i/n)*(1-i/n)
  a.writeInt16LE(Math.round(18000*Math.sin(p)*amp),44+i*2)
 }
 const dir=path.join(out,'sfx',['bell','hit','shine'].includes(name)?'world':'hero')
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(path.join(dir,name+'.wav'),a)
}
fs.copyFileSync(path.join(__dirname,'../design/narrative/story.json'),path.join(out,'../data/story.json'))
