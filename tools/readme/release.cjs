const fs = require('node:fs')
const assert = require('node:assert/strict')
const {draw,platforms} = require('./buttons.cjs')
const {gameVersion:version} = require('../../package.json')
const {buildNumber} = require('../native.json')
const repo = 'anhaohighness/GameCampus'
const tag = 'v'+version
const page = `https://github.com/${repo}/releases`
const read = path => fs.readFileSync(path,'utf8')
function render(rel){
  assert.equal(rel.tag_name,tag,'Release must match package.json')
  assert.equal(rel.html_url,`${page}/tag/${tag}`)
  assert(!rel.draft && !rel.prerelease, 'Use a published stable release')
  const files = ['Windows-x64.exe','Android-arm64.apk','iOS-Creator.zip','Windows-x64.zip'].map(s=>`DancingStar-${version}-${s}`)
  files.push('SHA256SUMS.txt')
  const assets=files.map(name=>{
    const matches=rel.assets.filter(a=>a.name===name)
    assert.equal(matches.length,1,`Missing or duplicated ${name}`)
    const [a]=matches
    assert(a.state==='uploaded' && Number.isSafeInteger(a.size) && a.size>0,`Incomplete ${name}`)
    assert.equal(a.browser_download_url,`${page}/download/${tag}/${name}`)
    return a
  })
  const output={}
  const url=i=>assets[i].browser_download_url
  const size=i=>(assets[i].size/1048576).toFixed(1)
  const labels=['下载 Windows x64 安装包 EXE','下载 Android ARM64 测试版 APK','下载 iOS Creator 工程 ZIP']
  const buttons=platforms.map(([name],i)=>{
    const file=`docs/${name}.svg`
    output[file]=draw(i,size(i),tag,labels[i])
    return `[![${labels[i]}](${file})](${url(i)})`
  })
  let md=read('README.md').replaceAll('\r\n','\n')
  function section(key,content){
    const start=`<!-- ${key} -->`,end=`<!-- /${key} -->`
    assert(md.split(start).length===2 && md.split(end).length===2 && md.indexOf(start)<md.indexOf(end),`Invalid ${key} markers`)
    const a=md.indexOf(start)+start.length,b=md.indexOf(end)
    md=md.slice(0,a)+'\n\n'+content+'\n\n'+md.slice(b)
  }
  section('downloads',`**星归 · ${tag}**　[更新日志](${rel.html_url}) · [历史](${page})

${buttons.join('\n')}

[Windows 便携 ZIP](${url(3)})　·　[SHA-256 校验](${url(4)})`)
  section('install',`- **Windows x64**　[EXE 安装包](${url(0)}) 需要 .NET Framework 4.8，当前未签名。首次启动可[选择目录](docs/native/choose-location.png)，按住 Shift 打开安装包可重选。便携版请完整解压后运行 DancingStar.exe。
- **Android 8.0 及以上**　[ARM64 测试包](${url(1)}) 使用调试签名，构建号 ${buildNumber}。
- **iPhone / iPad**　[Creator 工程](${url(2)}) 需在 Mac 上用 Creator 导出，再用 Xcode 编译签名。暂未提供 IPA。`)
  // Render only plain prose from the first paragraph. Never embed release HTML.
  const lead=(rel.body||'').trim().split(/\r?\n\s*\r?\n/)[0]
  const safe=lead.length<180 && !/[<>\n\r*#@[\]`|\\_]/.test(lead)
  section('notes',`**[${tag} 版本更新](${rel.html_url})**　${safe&&lead?lead:'查看本次更新内容和平台说明。'}`)
  output['docs/aurora.svg']=read('docs/aurora.svg').replace(/<title id="title">[^<]*<\/title>/,`<title id="title">舞星 · The Dancing Star · ${tag}</title>`)
  assert(output['docs/aurora.svg'].includes(tag))
  assert.deepEqual(new Set(md.match(/https:\/\/github\.com\/[^)\s]+\/releases\/download\/[^)\s]+/g)),new Set(assets.map(a=>a.browser_download_url)))
  output['README.md']=md
  return output
}
async function run(){
  const args=process.argv.slice(2)
  const i=args.indexOf('--from')
  let release
  if(i>=0)release=JSON.parse(read(args[i+1]))
  else {
    const res=await fetch(`https://api.github.com/repos/${repo}/releases/tags/${tag}`,{signal:AbortSignal.timeout(25000)})
    if(!res.ok)throw Error(`Release ${tag} HTTP ${res.status}`)
    release=await res.json()
  }
  const files=render(release)
  const changed=Object.keys(files).filter(file=>!fs.existsSync(file)||read(file)!==files[file])
  if(args.includes('--check'))assert.deepEqual(changed,[],'Stale release links or artwork')
  else for(const file of changed)fs.writeFileSync(file,files[file])
  console.log(`${tag} · 5 verified assets · ${changed.length} files updated`)
}
if(require.main===module)run().catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={render}
