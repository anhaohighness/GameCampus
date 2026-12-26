'use strict'
// Run only while playing on a trusted private network. Serve the packaged page only.
const http=require('node:http'),os=require('node:os'),fs=require('node:fs'),path=require('node:path')
const page=fs.readFileSync(path.join(__dirname,'Game','index.html'))
function start(host){
 const server=http.createServer((req,res)=>{
  if(req.method!=='GET'||req.url!=='/'){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':page.length,'Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff'})
  res.end(page)
 })
 server.on('error',e=>console.error(host, e.code))
 server.listen(8713,host,()=>console.log('Safari   http://'+host+':8713/'))
 return server
}
if(require.main===module){
 const local=Object.values(os.networkInterfaces()).flat().filter(a=>!a.internal&&a.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address))
 if(!local.length){console.error('Connect Windows to your trusted home Wi-Fi first.');process.exitCode=1}
 else{
  console.log('Open a URL below in Safari on the same Wi-Fi. Ctrl+C to stop sharing the game.')
  for(const {address} of local)start(address)
 }
}
module.exports=start
